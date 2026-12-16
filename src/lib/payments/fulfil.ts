// Server only. Runs once when a payment is confirmed (Square webhook, or a total of zero).
// The first caller flips status created -> paid; anyone arriving later changes nothing, so retries are safe.

import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/email/resend';
import { refundIdempotencyKey, refundPayment } from '@/lib/square/client';
import { isLive } from '@/lib/billing/player-plans';

type Admin = ReturnType<typeof createAdminClient>;
type Breakdown = { scoresUsed?: number; promoId?: string | null; fee?: { coachPricePence: number; feePence: number; coachReceivesPence: number }; coachId?: string };
type PaymentRow = { id: string; user_id: string; kind: string; ref_id: string | null; plan: string | null; total_pence: number; breakdown: Breakdown | null };
type RefundFlag = 'refunded' | 'refund_failed' | 'closed';

const BOOKABLE = new Set(['published', 'assigned']);

/** Square will be asked again. The purchase was not granted and the customer is still charged. */
export class RefundStillDue extends Error {
  constructor() {
    super('Refund is still due');
    this.name = 'RefundStillDue';
  }
}

export function isRefundStillDue(err: unknown): boolean {
  return err instanceof RefundStillDue;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? { ...(value as Record<string, unknown>) } : {};
}

function refundErrorText(err: unknown): string {
  const message = err instanceof Error ? err.message : 'Refund failed';
  return message.replace(/\s+/g, ' ').slice(0, 300);
}

function needsRefundRetry(row: { status?: string | null; breakdown?: unknown }): boolean {
  if (row.status === 'refunded') return false;
  if (row.status === 'refund_failed') return true;
  return asRecord(row.breakdown).refund_pending === true;
}

function isMissingRpc(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const message = error.message ?? '';
  return error.code === 'PGRST202' || /could not find the function/i.test(message) || /does not exist/i.test(message);
}

async function sessionRoom(admin: Admin, sessionId: string): Promise<{ open: boolean; count: number; max: number }> {
  const { data: s } = await admin.from('small_group_sessions').select('status, max_players').eq('id', sessionId).maybeSingle();
  const { count } = await admin.from('small_group_bookings').select('id', { count: 'exact', head: true }).eq('session_id', sessionId).eq('status', 'paid');
  return { open: !!s && BOOKABLE.has(s.status as string), count: count ?? 0, max: (s?.max_players as number | undefined) ?? 0 };
}

async function tellBuyerRefundFailed(admin: Admin, userId: string | null | undefined, totalPence: number | null | undefined): Promise<void> {
  if (!userId) return;
  const { data } = await admin.auth.admin.getUserById(userId);
  const email = data?.user?.email;
  if (!email) return;
  const amount = ((totalPence ?? 0) / 100).toFixed(2);
  await sendEmail({
    to: email,
    subject: 'Your SHIFTUP refund needs another try',
    text: `We could not finish the refund for your payment of £${amount}. The purchase was not unlocked. We will try the refund again. If the charge is still on your card tomorrow, reply to this email and we will sort it.`,
  });
}

/** Leave the charge visible. refund_failed once the constraint allows it; otherwise a flag on the row. */
async function markRefundFailed(admin: Admin, paymentId: string, err: unknown): Promise<void> {
  const { data } = await admin.from('square_payments').select('id, user_id, total_pence, breakdown').eq('id', paymentId).maybeSingle();
  const breakdown = asRecord(data?.breakdown);
  const first = breakdown.refund_pending !== true && !breakdown.refund_error;
  breakdown.refund_pending = true;
  breakdown.refund_error = refundErrorText(err);
  breakdown.refund_failed_at = new Date().toISOString();
  console.error('[fulfil] refund failed', paymentId, breakdown.refund_error);
  const { error } = await admin.from('square_payments').update({ status: 'refund_failed', breakdown }).eq('id', paymentId);
  if (error) {
    console.error('[fulfil] refund_failed status was not saved:', error.message);
    await admin.from('square_payments').update({ breakdown }).eq('id', paymentId);
  }
  if (first) await tellBuyerRefundFailed(admin, data?.user_id as string | undefined, data?.total_pence as number | undefined);
}

async function retryOne(admin: Admin, paymentId: string): Promise<boolean> {
  const { data } = await admin.from('square_payments').select('id, status, total_pence, square_payment_id, breakdown').eq('id', paymentId).maybeSingle();
  if (!data || !needsRefundRetry(data)) return false;
  const squarePaymentId = data.square_payment_id as string | null;
  const total = data.total_pence as number;
  if (!squarePaymentId || !(total > 0)) return false;
  try {
    await refundPayment(squarePaymentId, total, refundIdempotencyKey(data.id as string), 'SHIFTUP refund');
  } catch (err) {
    await markRefundFailed(admin, paymentId, err);
    return false;
  }
  const breakdown = asRecord(data.breakdown);
  delete breakdown.refund_error;
  breakdown.refund_pending = false;
  await admin.from('square_payments').update({ status: 'refunded', breakdown }).eq('id', paymentId);
  return true;
}

/** Try every charge whose refund has not finished. Staff can call this after Square has stopped retrying. */
export async function retryOutstandingRefunds(): Promise<{ retried: number; stillFailing: number }> {
  const admin = createAdminClient();
  const { data } = await admin.from('square_payments').select('id').or('status.eq.refund_failed,breakdown->>refund_pending.eq.true').limit(100);
  let retried = 0;
  let stillFailing = 0;
  for (const row of data ?? []) {
    if (await retryOne(admin, row.id as string)) retried += 1;
    else stillFailing += 1;
  }
  return { retried, stillFailing };
}

export async function retryFailedRefund(paymentId: string): Promise<boolean> {
  return retryOne(createAdminClient(), paymentId);
}

/** Money back, and the payment closed, when the purchase must not be granted. Scores and promos have not been applied yet. */
async function closeWithoutGrant(admin: Admin, payment: { id: string; total_pence: number }, squarePaymentId: string | null): Promise<RefundFlag> {
  const charged = !!(squarePaymentId && payment.total_pence > 0);
  if (!charged) {
    await admin.from('square_payments').update({ status: 'refunded' }).eq('id', payment.id);
    return 'closed';
  }
  try {
    await refundPayment(squarePaymentId as string, payment.total_pence, refundIdempotencyKey(payment.id), 'SHIFTUP refund');
  } catch (err) {
    await markRefundFailed(admin, payment.id, err);
    return 'refund_failed';
  }
  await admin.from('square_payments').update({ status: 'refunded' }).eq('id', payment.id);
  return 'refunded';
}

async function closeOrThrow(admin: Admin, payment: { id: string; total_pence: number }, squarePaymentId: string | null): Promise<void> {
  if (await closeWithoutGrant(admin, payment, squarePaymentId) === 'refund_failed') throw new RefundStillDue();
}

async function hasLivePlan(admin: Admin, userId: string, role: string): Promise<boolean> {
  if (role === 'player') {
    const { data } = await admin.from('player_subscriptions').select('status').eq('user_id', userId).maybeSingle();
    return isLive((data?.status as string | undefined) ?? null);
  }
  if (role !== 'coach' && role !== 'parent') return false;
  const { data } = await admin.from('plan_subscriptions').select('status').eq('user_id', userId).eq('role', role).maybeSingle();
  return isLive((data?.status as string | undefined) ?? null);
}

/** True when this payment is the one that should own the plan. False when a live plan from another payment is already there. */
async function grantPlan(admin: Admin, row: PaymentRow): Promise<boolean> {
  const [role, key] = (row.plan ?? '').split(':');
  if (!role || !key) return false;
  const { data, error } = await admin.rpc('grant_plan_if_clear', {
    p_user_id: row.user_id,
    p_role: role,
    p_plan: key,
    p_price_pence: row.total_pence,
  });
  if (!error && data === true) return true;
  if (!error && data === false) return false;
  if (error && !isMissingRpc(error)) console.error('[fulfil] grant_plan_if_clear:', error.message);
  if (await hasLivePlan(admin, row.user_id, role)) return false;
  if (role === 'player') {
    await admin.from('player_subscriptions').upsert({ user_id: row.user_id, plan: key, kind: 'individual', status: 'active', price_pence: row.total_pence }, { onConflict: 'user_id' });
  } else if (role === 'coach' || role === 'parent') {
    await admin.from('plan_subscriptions').upsert({ user_id: row.user_id, role, plan: key, status: 'active', price_pence: row.total_pence, updated_at: new Date().toISOString() }, { onConflict: 'user_id,role' });
  } else {
    return false;
  }
  return true;
}

/** claimed: the spot is theirs. refused: refund. fallback: the database function is not installed yet. */
async function claimSpot(admin: Admin, row: PaymentRow): Promise<'claimed' | 'refused' | 'fallback'> {
  const { data, error } = await admin.rpc('claim_small_group_spot', {
    p_session_id: row.ref_id,
    p_user_id: row.user_id,
    p_payment_id: row.id,
  });
  if (!error && data === true) return 'claimed';
  if (!error && data === false) return 'refused';
  if (error && !isMissingRpc(error)) console.error('[fulfil] claim_small_group_spot:', error.message);
  return 'fallback';
}

function isSelfBooking(p: { kind: string; user_id: string }, b: Breakdown): boolean {
  return (p.kind === 'analysis_review' || p.kind === 'one_to_one') && !!b.coachId && b.coachId === p.user_id;
}

export async function fulfilPayment(paymentId: string, squarePaymentId: string | null): Promise<boolean> {
  const admin = createAdminClient();
  const { data: prior } = await admin.from('square_payments').select('id, status, breakdown').eq('id', paymentId).maybeSingle();
  if (prior && needsRefundRetry(prior)) {
    if (!(await retryOne(admin, paymentId))) throw new RefundStillDue();
    return false;
  }

  const { data: p } = await admin
    .from('square_payments')
    .update({ status: 'paid', paid_at: new Date().toISOString(), square_payment_id: squarePaymentId })
    .eq('id', paymentId)
    .eq('status', 'created')
    .select('id, user_id, kind, ref_id, plan, total_pence, breakdown')
    .maybeSingle();
  if (!p) return false;
  const b = (p.breakdown ?? {}) as Breakdown;
  const row = p as PaymentRow;

  // A coach paying their own sheet must not earn a payout, even when Scores bring the total to £0.
  if (isSelfBooking(row, b)) {
    await closeOrThrow(admin, row, squarePaymentId);
    return false;
  }

  if (row.kind === 'small_group' && row.ref_id) {
    const claim = await claimSpot(admin, row);
    if (claim === 'refused') {
      await closeOrThrow(admin, row, squarePaymentId);
      return false;
    }
    if (claim === 'fallback') {
      const before = await sessionRoom(admin, row.ref_id);
      if (!before.open || before.count >= before.max) {
        await closeOrThrow(admin, row, squarePaymentId);
        return false;
      }
      await admin.from('small_group_bookings').upsert({ session_id: row.ref_id, user_id: row.user_id, payment_id: row.id, status: 'paid' }, { onConflict: 'session_id,user_id' });
      const after = await sessionRoom(admin, row.ref_id);
      if (!after.open || after.count > after.max) {
        await admin.from('small_group_bookings').update({ status: 'refunded' }).eq('payment_id', row.id);
        await closeOrThrow(admin, row, squarePaymentId);
        return false;
      }
    }
  }

  // A second plan payment must be refunded before Scores or a promo are taken.
  if (row.kind === 'plan' && row.plan) {
    if (!(await grantPlan(admin, row))) {
      await closeOrThrow(admin, row, squarePaymentId);
      return false;
    }
  }

  // Scores are taken only now, once the payment is real.
  if ((b.scoresUsed ?? 0) > 0) await admin.rpc('increment_creds_balance', { p_user_id: row.user_id, p_amount: -(b.scoresUsed as number) });

  if (b.promoId) {
    await admin.from('promo_redemptions').insert({ promo_id: b.promoId, user_id: row.user_id, payment_id: row.id });
    const { data: pr } = await admin.from('promo_codes').select('redeemed_count').eq('id', b.promoId).maybeSingle();
    if (pr) await admin.from('promo_codes').update({ redeemed_count: pr.redeemed_count + 1 }).eq('id', b.promoId);
  }

  if ((row.kind === 'analysis_review' || row.kind === 'one_to_one') && b.fee && b.coachId && b.coachId !== row.user_id) {
    await admin.from('coach_payout_ledger').insert({
      coach_user_id: b.coachId,
      source_kind: row.kind,
      source_id: row.id,
      payment_id: row.id,
      gross_pence: b.fee.coachPricePence,
      fee_pence: b.fee.coachPricePence - b.fee.coachReceivesPence,
      amount_pence: b.fee.coachReceivesPence,
      state: 'pending',
    });
  }

  const { data: u } = await admin.auth.admin.getUserById(row.user_id);
  if (u?.user?.email) {
    await sendEmail({ to: u.user.email, subject: 'Your SHIFTUP payment is confirmed', text: `Thank you. Your payment of £${(row.total_pence / 100).toFixed(2)} is confirmed and your purchase is unlocked.\n\nSHIFTUP: From Grassroots to Greatness` }).catch(() => undefined);
  }
  return true;
}

/** A refused charge: the purchase was never granted, and the refund has not finished. */
function chargeWasRefused(row: { status?: string | null; breakdown?: unknown }): boolean {
  if (row.status === 'refund_failed') return true;
  // Before refund_failed is allowed, the row stays paid and the flag carries the same meaning.
  return row.status === 'paid' && asRecord(row.breakdown).refund_pending === true;
}

/**
 * Takes back what a paid purchase granted, once, when Square has refunded it in full.
 * A partial refund leaves the purchase in place. Scores are not put back here: the only balance
 * function also raises lifetime earnings, which would issue scratch cards.
 * A refused charge (duplicate plan, full session) is only closed: it never granted a plan or a promo.
 */
export async function revokePaidPurchase(squarePaymentId: string, refundedPence?: number): Promise<boolean> {
  const admin = createAdminClient();
  const { data: found } = await admin.from('square_payments').select('id, total_pence, status, breakdown').eq('square_payment_id', squarePaymentId).maybeSingle();
  if (!found) return false;
  if (refundedPence != null && refundedPence < (found.total_pence as number)) return false;
  if (chargeWasRefused(found)) {
    const breakdown = asRecord(found.breakdown);
    delete breakdown.refund_error;
    breakdown.refund_pending = false;
    await admin.from('square_payments').update({ status: 'refunded', breakdown }).eq('id', found.id as string);
    return true;
  }
  if (found.status !== 'paid') return false;
  return undoPurchase(admin, found.id as string);
}

/** Same reversal, looked up by our payment id. Used when we already refunded Square ourselves. */
export async function undoPurchase(admin: Admin, paymentId: string): Promise<boolean> {
  const { data: p } = await admin
    .from('square_payments')
    .update({ status: 'refunded' })
    .eq('id', paymentId)
    .eq('status', 'paid')
    .select('id, user_id, kind, ref_id, plan, total_pence, breakdown')
    .maybeSingle();
  if (!p) return false;
  const row = p as PaymentRow;
  const b = (row.breakdown ?? {}) as Breakdown;
  // The status flip already happened. A refused charge never granted these, so nothing is taken back.
  if (asRecord(row.breakdown).refund_pending === true) {
    const breakdown = asRecord(row.breakdown);
    delete breakdown.refund_error;
    breakdown.refund_pending = false;
    await admin.from('square_payments').update({ breakdown }).eq('id', paymentId);
    return true;
  }

  if (b.promoId) {
    const { data: pr } = await admin.from('promo_codes').select('redeemed_count').eq('id', b.promoId).maybeSingle();
    if (pr && pr.redeemed_count > 0) {
      await admin.from('promo_codes').update({ redeemed_count: pr.redeemed_count - 1 }).eq('id', b.promoId).eq('redeemed_count', pr.redeemed_count);
    }
  }

  if (row.kind === 'plan' && row.plan) {
    const [role] = row.plan.split(':');
    if (role === 'player') {
      await admin.from('player_subscriptions').update({ status: 'canceled', cancel_at_period_end: false }).eq('user_id', row.user_id);
    } else {
      await admin.from('plan_subscriptions').update({ status: 'canceled', updated_at: new Date().toISOString() }).eq('user_id', row.user_id).eq('role', role);
    }
  } else if (row.kind === 'small_group') {
    await admin.from('small_group_bookings').update({ status: 'refunded' }).eq('payment_id', row.id);
  } else if (row.kind === 'analysis_review' || row.kind === 'one_to_one') {
    await admin.from('coach_payout_ledger').delete().eq('payment_id', row.id).in('state', ['pending', 'available']);
  }
  return true;
}

/** A coach's earnings for a booking move from Pending to Available when the review or session is done. */
export async function releaseLedger(sourceKind: 'analysis_review' | 'one_to_one' | 'small_group', sourceId: string, coachId: string): Promise<boolean> {
  const { data } = await createAdminClient()
    .from('coach_payout_ledger')
    .update({ state: 'available', available_at: new Date().toISOString() })
    .eq('source_kind', sourceKind).eq('source_id', sourceId).eq('coach_user_id', coachId).eq('state', 'pending')
    .select('id');
  return (data?.length ?? 0) > 0;
}
