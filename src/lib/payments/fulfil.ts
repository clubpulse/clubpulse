// Server only. Runs once when a payment is confirmed (Square webhook, or a total of zero).
// The first caller flips status created -> paid; anyone arriving later changes nothing, so retries are safe.

import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/email/resend';
import { refundIdempotencyKey, refundPayment } from '@/lib/square/client';

type Admin = ReturnType<typeof createAdminClient>;
type Breakdown = { scoresUsed?: number; promoId?: string | null; fee?: { coachPricePence: number; feePence: number; coachReceivesPence: number }; coachId?: string };
type PaymentRow = { id: string; user_id: string; kind: string; ref_id: string | null; plan: string | null; total_pence: number; breakdown: Breakdown | null };

const BOOKABLE = new Set(['published', 'assigned']);

async function sessionRoom(admin: Admin, sessionId: string): Promise<{ open: boolean; count: number; max: number }> {
  const { data: s } = await admin.from('small_group_sessions').select('status, max_players').eq('id', sessionId).maybeSingle();
  const { count } = await admin.from('small_group_bookings').select('id', { count: 'exact', head: true }).eq('session_id', sessionId).eq('status', 'paid');
  return { open: !!s && BOOKABLE.has(s.status as string), count: count ?? 0, max: (s?.max_players as number | undefined) ?? 0 };
}

/** Money back, and the payment closed, when the purchase must not be granted. Scores and promos have not been applied yet. */
async function closeWithoutGrant(admin: Admin, payment: { id: string; total_pence: number }, squarePaymentId: string | null): Promise<void> {
  const charged = !!(squarePaymentId && payment.total_pence > 0);
  let refunded = !charged;
  if (charged) {
    try {
      await refundPayment(squarePaymentId as string, payment.total_pence, refundIdempotencyKey(payment.id), 'SHIFTUP refund');
      refunded = true;
    } catch (err) {
      console.error('[fulfil] refund failed:', err);
    }
  }
  await admin.from('square_payments').update(refunded ? { status: 'refunded' } : { status: 'failed', paid_at: null }).eq('id', payment.id);
}

function isSelfBooking(p: { kind: string; user_id: string }, b: Breakdown): boolean {
  return (p.kind === 'analysis_review' || p.kind === 'one_to_one') && !!b.coachId && b.coachId === p.user_id;
}

export async function fulfilPayment(paymentId: string, squarePaymentId: string | null): Promise<boolean> {
  const admin = createAdminClient();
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
    await closeWithoutGrant(admin, row, squarePaymentId);
    return false;
  }

  if (row.kind === 'small_group' && row.ref_id) {
    const before = await sessionRoom(admin, row.ref_id);
    if (!before.open || before.count >= before.max) {
      await closeWithoutGrant(admin, row, squarePaymentId);
      return false;
    }
    await admin.from('small_group_bookings').upsert({ session_id: row.ref_id, user_id: row.user_id, payment_id: row.id, status: 'paid' }, { onConflict: 'session_id,user_id' });
    const after = await sessionRoom(admin, row.ref_id);
    if (!after.open || after.count > after.max) {
      await admin.from('small_group_bookings').update({ status: 'refunded' }).eq('payment_id', row.id);
      await closeWithoutGrant(admin, row, squarePaymentId);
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

  if (row.kind === 'plan' && row.plan) {
    const [role, key] = row.plan.split(':');
    if (role === 'player') {
      await admin.from('player_subscriptions').upsert({ user_id: row.user_id, plan: key, kind: 'individual', status: 'active', price_pence: row.total_pence }, { onConflict: 'user_id' });
    } else {
      await admin.from('plan_subscriptions').upsert({ user_id: row.user_id, role, plan: key, status: 'active', price_pence: row.total_pence, updated_at: new Date().toISOString() }, { onConflict: 'user_id,role' });
    }
  } else if ((row.kind === 'analysis_review' || row.kind === 'one_to_one') && b.fee && b.coachId && b.coachId !== row.user_id) {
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

/**
 * Takes back what a paid purchase granted, once, when Square has refunded it in full.
 * A partial refund leaves the purchase in place. Scores are not put back here: the only balance
 * function also raises lifetime earnings, which would issue scratch cards.
 */
export async function revokePaidPurchase(squarePaymentId: string, refundedPence?: number): Promise<boolean> {
  const admin = createAdminClient();
  const { data: found } = await admin.from('square_payments').select('id, total_pence, status').eq('square_payment_id', squarePaymentId).maybeSingle();
  if (!found || found.status !== 'paid') return false;
  if (refundedPence != null && refundedPence < (found.total_pence as number)) return false;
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
