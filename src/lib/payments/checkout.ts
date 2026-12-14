// Server only. Starts a Square checkout: works out the price on the server, records it, and returns the Square page.
// The browser only ever says what it wants to buy. It never sends a price or a discount.

import { randomUUID } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { createPaymentLink, squareConfigured } from '@/lib/square/client';
import { feeBreakdown, isFeeMode, priceCheckout, type PriceBreakdown, type Promo } from '@/lib/payments/pricing';
import { findPlan } from '@/lib/payments/plans';
import { fulfilPayment } from '@/lib/payments/fulfil';
import { isLive } from '@/lib/billing/player-plans';
import { accountLockFor } from '@/lib/account/lock';

const SITE = (process.env.NEXT_PUBLIC_APP_URL ?? 'https://shiftup.club').replace(/\/$/, '');

export type CheckoutRequest =
  | { kind: 'plan'; role: string; plan: string; promoCode?: string | null; scores?: number }
  | { kind: 'analysis_review' | 'one_to_one'; coachId: string; promoCode?: string | null; scores?: number }
  | { kind: 'small_group'; sessionId: string; promoCode?: string | null; scores?: number };

export type CheckoutResult = { ok: true; url: string; paymentId: string; breakdown: PriceBreakdown } | { ok: false; error: string; status: number };

type PromoRow = { id: string; kind: 'percent' | 'fixed'; percent: number | null; fixed_pence: number | null; active: boolean; stacks: boolean; starts_at: string | null; ends_at: string | null; max_redemptions: number | null; redeemed_count: number };

export function promoUsable(p: PromoRow, now = new Date()): boolean {
  if (!p.active) return false;
  if (p.starts_at && new Date(p.starts_at) > now) return false;
  if (p.ends_at && new Date(p.ends_at) < now) return false;
  if (p.max_redemptions != null && p.redeemed_count >= p.max_redemptions) return false;
  return true;
}

async function hasLivePlan(admin: ReturnType<typeof createAdminClient>, userId: string, role: string): Promise<boolean> {
  if (role === 'player') {
    const { data } = await admin.from('player_subscriptions').select('status').eq('user_id', userId).maybeSingle();
    return isLive((data?.status as string | undefined) ?? null);
  }
  if (role !== 'coach' && role !== 'parent') return false;
  const { data } = await admin.from('plan_subscriptions').select('status').eq('user_id', userId).eq('role', role).maybeSingle();
  return isLive((data?.status as string | undefined) ?? null);
}

export async function startCheckout(userId: string, email: string | null, req: CheckoutRequest): Promise<CheckoutResult> {
  const admin = createAdminClient();

  // A junior never pays: a parent or guardian does it from their own account.
  if ((await accountLockFor(admin, userId)).junior) return { ok: false, error: 'A parent or guardian needs to buy this for you.', status: 403 };

  // 1. What is being bought, and what it costs before any saving.
  let basePence = 0;
  let name = '';
  let clubDiscountApplies = false;
  let refId: string | null = null;
  let plan: string | null = null;
  let subscriptionPlanEnv: { std: string; club: string } | null = null;
  let extra: Record<string, unknown> = {};

  if (req.kind === 'plan') {
    const def = findPlan(req.role, req.plan);
    if (!def) return { ok: false, error: 'That plan does not exist.', status: 400 };
    // The public player switch. Coach and parent plans are not behind it. Checked here so every caller hits it.
    if (def.role === 'player' && process.env.NEXT_PUBLIC_PLAYER_CHECKOUT !== 'on') {
      return { ok: false, error: 'Online payment is not open yet.', status: 403 };
    }
    if (await hasLivePlan(admin, userId, def.role)) {
      return { ok: false, error: 'You already have a plan. Use "Cancel my plan" to change it.', status: 409 };
    }
    basePence = def.pence;
    name = `SHIFTUP ${def.label} (monthly)`;
    clubDiscountApplies = true;
    plan = `${def.role}:${def.key}`;
    subscriptionPlanEnv = { std: def.squarePlanEnv, club: def.squareClubPlanEnv };
  } else if (req.kind === 'small_group') {
    const { data: s } = await admin.from('small_group_sessions').select('id, title, price_pence, status, max_players').eq('id', req.sessionId).maybeSingle();
    if (!s || s.status !== 'published') return { ok: false, error: 'That session is not open for booking.', status: 404 };
    const { count } = await admin.from('small_group_bookings').select('id', { count: 'exact', head: true }).eq('session_id', s.id).eq('status', 'paid');
    if ((count ?? 0) >= s.max_players) return { ok: false, error: 'That session is full.', status: 409 };
    basePence = s.price_pence;
    name = `Small-group session: ${s.title}`;
    refId = s.id;
  } else {
    if (req.coachId === userId) return { ok: false, error: 'You cannot book yourself.', status: 403 };
    const sheetKind = req.kind === 'analysis_review' ? 'analysis' : 'one_to_one';
    const { data: sheet } = await admin.from('coach_pricing_sheets').select('price_pence, fee_mode').eq('coach_user_id', req.coachId).eq('sheet_kind', sheetKind).maybeSingle();
    if (!sheet || !isFeeMode(sheet.fee_mode)) return { ok: false, error: 'This coach has not set a price for that yet.', status: 404 };
    // Only DBS-verified coaches can take a booking.
    if (!(await coachHasValidDbs(req.coachId))) return { ok: false, error: 'This coach cannot take bookings yet.', status: 403 };
    const fee = feeBreakdown(sheet.price_pence, sheet.fee_mode);
    basePence = fee.payerPaysPence;
    name = req.kind === 'analysis_review' ? 'Clip or 3D review' : '1-to-1 coaching session';
    refId = req.coachId;
    extra = { coachId: req.coachId, fee };
  }

  // 2. Savings the server knows about.
  const { data: verified } = await admin.rpc('is_verified_club_member', { uid: userId });
  let promo: Promo | null = null;
  let promoRow: PromoRow | null = null;
  if (req.promoCode) {
    const { data } = await admin.from('promo_codes').select('*').ilike('code', req.promoCode.trim()).maybeSingle();
    if (!data || !promoUsable(data as PromoRow)) return { ok: false, error: 'That promo code is not valid.', status: 400 };
    promoRow = data as PromoRow;
    promo = promoRow.kind === 'percent' ? { kind: 'percent', percent: promoRow.percent ?? 0 } : { kind: 'fixed', pence: promoRow.fixed_pence ?? 0 };
  }
  const { data: wallet } = await admin.from('creds_wallet').select('flexi_balance').eq('user_id', userId).maybeSingle();
  // The verified club saving always stacks: base -> -20% club -> -promo -> -Scores.
  const clubOn = !!verified && clubDiscountApplies;
  const breakdown = priceCheckout({
    basePence,
    verifiedClubMember: clubOn,
    clubDiscountApplies,
    promo,
    scoresToSpend: req.scores ?? 0,
    scoresBalance: wallet?.flexi_balance ?? 0,
  });

  // 3. Record it before sending the buyer anywhere.
  const { data: pay, error } = await admin
    .from('square_payments')
    .insert({ user_id: userId, kind: req.kind, ref_id: refId, plan, total_pence: breakdown.totalPence, breakdown: { ...breakdown, promoId: promoRow?.id ?? null, clubMember: clubOn, ...extra } })
    .select('id')
    .single();
  if (error || !pay) return { ok: false, error: 'Could not start the payment. Nothing has been charged.', status: 500 };

  // Nothing to pay (Scores and savings cover it): unlock straight away.
  if (breakdown.totalPence === 0) {
    await fulfilPayment(pay.id, null);
    return { ok: true, url: `${SITE}/dashboard?paid=1`, paymentId: pay.id, breakdown };
  }

  if (!squareConfigured()) {
    await admin.from('square_payments').update({ status: 'failed' }).eq('id', pay.id);
    return { ok: false, error: 'Online payment is not switched on yet.', status: 503 };
  }
  const planId = subscriptionPlanEnv ? process.env[clubOn ? subscriptionPlanEnv.club : subscriptionPlanEnv.std] || process.env[subscriptionPlanEnv.std] : undefined;
  try {
    const link = await createPaymentLink({
      idempotencyKey: randomUUID(),
      name,
      totalPence: breakdown.totalPence,
      redirectUrl: `${SITE}/dashboard?paid=1`,
      buyerEmail: email,
      note: `shiftup:${pay.id}`,
      subscriptionPlanId: planId || undefined,
    });
    await admin.from('square_payments').update({ square_order_id: link.orderId, square_payment_link: link.url }).eq('id', pay.id);
    return { ok: true, url: link.url, paymentId: pay.id, breakdown };
  } catch (err) {
    console.error('[checkout] square link failed:', err);
    await admin.from('square_payments').update({ status: 'failed' }).eq('id', pay.id);
    return { ok: false, error: 'Could not start the payment. Nothing has been charged.', status: 502 };
  }
}

export async function coachHasValidDbs(coachId: string): Promise<boolean> {
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await createAdminClient().from('dbs_checks').select('id').eq('user_id', coachId).eq('status', 'valid').or(`expiry_date.is.null,expiry_date.gte.${today}`).limit(1);
  return (data?.length ?? 0) > 0;
}
