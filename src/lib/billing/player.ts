// Server-only. A player's own paid plan: what they can buy, checkout, and managing it.
// The caller has already verified the user id.

import { cancelSubscription, squareConfigured } from '@/lib/square/client';
import { startCheckout } from '@/lib/payments/checkout';
import { mapSquareSubscription } from '@/lib/payments/subscription';
import { createAdminClient } from '@/lib/supabase/admin';
import { getPrimaryClubId } from '@/lib/scores/context';
import type { SubscriptionTier } from '@/lib/types/subscription';
import { isLive, isPlayerPlan, PLAYER_PLANS, type Offer, type PlanKind, type PlayerPlan } from '@/lib/billing/player-plans';

/** Online payment stays off until this is set to "on" in Vercel. Square takes the payment; the app only links out to the web. */
export const playerCheckoutEnabled = (): boolean => process.env.NEXT_PUBLIC_PLAYER_CHECKOUT === 'on';

export type CurrentPlan = {
  plan: PlayerPlan;
  kind: PlanKind;
  status: string;
  pence: number | null;
  renews: string | null;
  endsAtPeriodEnd: boolean;
};
export type PlayerPlanView = {
  enabled: boolean;
  /** A junior cannot buy: a parent or guardian does it for them. */
  junior: boolean;
  offer: Offer;
  /** True for a verified club member: the 20% club saving stacks on every price shown. */
  verifiedClubMember: boolean;
  current: CurrentPlan | null;
};

type Row = {
  plan: string | null; kind: string | null; status: string; price_pence: number | null;
  square_subscription_id: string | null; current_period_end: string | null; cancel_at_period_end: boolean;
};

async function loadOffer(userId: string): Promise<{ offer: Offer; junior: boolean; verifiedClubMember: boolean }> {
  const admin = createAdminClient();
  const [{ data: junior }, { data: verified }] = await Promise.all([
    admin.from('club_members').select('club_id').eq('user_id', userId).eq('is_junior', true).limit(1),
    admin.rpc('is_verified_club_member', { uid: userId }),
  ]);
  // One simple set of individual plans. A verified club member's 20% saving is taken off at checkout, not sold as a separate add-on.
  const offer: Offer = { kind: 'individual', options: (Object.keys(PLAYER_PLANS) as PlayerPlan[]).map((p) => ({ plan: p, label: PLAYER_PLANS[p].label, pence: PLAYER_PLANS[p].pence })) };
  return { offer, junior: (junior ?? []).length > 0, verifiedClubMember: !!verified };
}

async function loadRow(userId: string): Promise<Row | null> {
  const { data } = await createAdminClient()
    .from('player_subscriptions')
    .select('plan, kind, status, price_pence, square_subscription_id, current_period_end, cancel_at_period_end')
    .eq('user_id', userId)
    .maybeSingle();
  return (data as Row | null) ?? null;
}

export async function getPlayerPlan(userId: string): Promise<PlayerPlanView> {
  const [{ offer, junior, verifiedClubMember }, row] = await Promise.all([loadOffer(userId), loadRow(userId)]);
  const current: CurrentPlan | null =
    row && isLive(row.status) && isPlayerPlan(row.plan) && (row.kind === 'individual' || row.kind === 'club_addon')
      ? { plan: row.plan, kind: row.kind, status: row.status, pence: row.price_pence, renews: row.current_period_end, endsAtPeriodEnd: row.cancel_at_period_end }
      : null;
  return { enabled: playerCheckoutEnabled(), junior, offer, verifiedClubMember, current };
}

type Result = { ok: true; url: string } | { ok: false; error: string; status: number };

/** Starts a monthly plan in Square checkout. The price, the 20% club saving and any promo are all worked out on the server. */
export async function createPlayerCheckout(userId: string, email: string | null, plan: unknown, extra: { promoCode?: string | null; scores?: number } = {}): Promise<Result> {
  if (!playerCheckoutEnabled()) return { ok: false, error: 'Online payment is not open yet.', status: 403 };
  if (!isPlayerPlan(plan)) return { ok: false, error: 'Choose a plan.', status: 400 };
  const row = await loadRow(userId);
  if (row && isLive(row.status)) return { ok: false, error: 'You already have a plan. Use "Cancel my plan" to change it.', status: 409 };
  const res = await startCheckout(userId, email, { kind: 'plan', role: 'player', plan, promoCode: extra.promoCode ?? null, scores: extra.scores ?? 0 });
  return res.ok ? { ok: true, url: res.url } : res;
}

/** Ends the plan at the end of the month already paid for. Square keeps it live until then. */
export async function cancelPlayerPlan(userId: string): Promise<Result> {
  const row = await loadRow(userId);
  if (!row || !isLive(row.status)) return { ok: false, error: 'You do not have a plan to cancel.', status: 404 };
  if (!row.square_subscription_id) return { ok: false, error: 'We could not find your subscription yet. Please try again shortly or contact hello@shiftup.club.', status: 409 };
  if (!squareConfigured()) return { ok: false, error: 'Online payment is not switched on yet.', status: 503 };
  const sub = await cancelSubscription(row.square_subscription_id);
  const state = mapSquareSubscription({ id: row.square_subscription_id, status: sub.status ?? 'ACTIVE', canceled_date: sub.canceled_date, charged_through_date: sub.charged_through_date });
  await createAdminClient().from('player_subscriptions').update({ status: state.status, cancel_at_period_end: state.cancelAtPeriodEnd, current_period_end: state.periodEnd }).eq('user_id', userId);
  return { ok: true, url: `/plan` };
}
