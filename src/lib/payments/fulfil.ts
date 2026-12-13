// Server only. Runs once when a payment is confirmed (Square webhook, or a total of zero).
// The first caller flips status created -> paid; anyone arriving later changes nothing, so retries are safe.

import { createAdminClient } from '@/lib/supabase/admin';
import { sendEmail } from '@/lib/email/resend';

type Breakdown = { scoresUsed?: number; promoId?: string | null; fee?: { coachPricePence: number; feePence: number; coachReceivesPence: number }; coachId?: string };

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

  // Scores are taken only now, once the payment is real.
  if ((b.scoresUsed ?? 0) > 0) await admin.rpc('increment_creds_balance', { p_user_id: p.user_id, p_amount: -(b.scoresUsed as number) });

  if (b.promoId) {
    await admin.from('promo_redemptions').insert({ promo_id: b.promoId, user_id: p.user_id, payment_id: p.id });
    const { data: pr } = await admin.from('promo_codes').select('redeemed_count').eq('id', b.promoId).maybeSingle();
    if (pr) await admin.from('promo_codes').update({ redeemed_count: pr.redeemed_count + 1 }).eq('id', b.promoId);
  }

  if (p.kind === 'plan' && p.plan) {
    const [role, key] = p.plan.split(':');
    if (role === 'player') {
      await admin.from('player_subscriptions').upsert({ user_id: p.user_id, plan: key, kind: 'individual', status: 'active', price_pence: p.total_pence }, { onConflict: 'user_id' });
    } else {
      await admin.from('plan_subscriptions').upsert({ user_id: p.user_id, role, plan: key, status: 'active', price_pence: p.total_pence, updated_at: new Date().toISOString() }, { onConflict: 'user_id,role' });
    }
  } else if (p.kind === 'small_group' && p.ref_id) {
    await admin.from('small_group_bookings').upsert({ session_id: p.ref_id, user_id: p.user_id, payment_id: p.id, status: 'paid' }, { onConflict: 'session_id,user_id' });
  } else if ((p.kind === 'analysis_review' || p.kind === 'one_to_one') && b.fee && b.coachId) {
    await admin.from('coach_payout_ledger').insert({
      coach_user_id: b.coachId,
      source_kind: p.kind,
      source_id: p.id,
      payment_id: p.id,
      gross_pence: b.fee.coachPricePence,
      fee_pence: b.fee.coachPricePence - b.fee.coachReceivesPence,
      amount_pence: b.fee.coachReceivesPence,
      state: 'pending',
    });
  }

  const { data: u } = await admin.auth.admin.getUserById(p.user_id);
  if (u?.user?.email) {
    await sendEmail({ to: u.user.email, subject: 'Your SHIFTUP payment is confirmed', text: `Thank you. Your payment of £${(p.total_pence / 100).toFixed(2)} is confirmed and your purchase is unlocked.\n\nSHIFTUP: From Grassroots to Greatness` }).catch(() => undefined);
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
