// POST /api/square/webhook: Square tells us a payment finished or was refunded.
// The signature is checked on the raw body before anything is read. Safe to receive twice.

import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhookSignature } from '@/lib/square/client';
import { createAdminClient } from '@/lib/supabase/admin';
import { fulfilPayment, isRefundStillDue, revokePaidPurchase } from '@/lib/payments/fulfil';
import { mapSquareSubscription, type SquareSubscription } from '@/lib/payments/subscription';
import { getInvoiceOrderId } from '@/lib/square/client';

type SquareEvent = { type?: string; data?: { object?: { payment?: { id?: string; order_id?: string; status?: string }; refund?: { payment_id?: string; status?: string; amount_money?: { amount?: number } }; subscription?: SquareSubscription & { invoice_ids?: string[]; customer_id?: string } } } };

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get('x-square-hmacsha256-signature'))) return NextResponse.json({ error: 'Bad signature' }, { status: 401 });
  let event: SquareEvent;
  try {
    event = JSON.parse(raw) as SquareEvent;
  } catch {
    return NextResponse.json({ error: 'Bad body' }, { status: 400 });
  }
  const admin = createAdminClient();
  const pay = event.data?.object?.payment;
  if ((event.type === 'payment.updated' || event.type === 'payment.created') && pay?.status === 'COMPLETED' && pay.order_id && pay.id) {
    const { data: row } = await admin.from('square_payments').select('id').eq('square_order_id', pay.order_id).maybeSingle();
    if (row) {
      try {
        await fulfilPayment(row.id, pay.id);
      } catch (err) {
        // Square retries a 500. A refund that did not finish is left as refund_failed and tried again.
        if (isRefundStillDue(err)) return NextResponse.json({ error: 'Refund still due' }, { status: 500 });
        throw err;
      }
    }
  }
  // Subscription lifecycle: keeps the plan's status, renewal date and cancel-at-period-end in step with Square.
  const sub = event.data?.object?.subscription;
  if ((event.type === 'subscription.created' || event.type === 'subscription.updated') && sub?.id) {
    const state = mapSquareSubscription(sub);
    let userId: string | null = null;
    const known = await admin.from('player_subscriptions').select('user_id').eq('square_subscription_id', sub.id).maybeSingle();
    userId = known.data?.user_id ?? null;
    const known2 = userId ? null : await admin.from('plan_subscriptions').select('user_id').eq('square_subscription_id', sub.id).maybeSingle();
    userId = userId ?? known2?.data?.user_id ?? null;
    // First sight of this subscription: find the buyer through the order its first invoice was raised for.
    if (!userId && sub.invoice_ids?.[0]) {
      try {
        const orderId = await getInvoiceOrderId(sub.invoice_ids[0]);
        const { data: row } = orderId ? await admin.from('square_payments').select('user_id, plan').eq('square_order_id', orderId).maybeSingle() : { data: null };
        if (row?.user_id) {
          userId = row.user_id;
          const role = String(row.plan ?? '').split(':')[0];
          if (role === 'player') await admin.from('player_subscriptions').upsert({ user_id: userId, square_subscription_id: sub.id, square_customer_id: sub.customer_id ?? null }, { onConflict: 'user_id' });
          else await admin.from('plan_subscriptions').update({ square_subscription_id: sub.id }).eq('user_id', userId).eq('role', role);
        }
      } catch (e) {
        console.error('[square webhook] could not match subscription:', e instanceof Error ? e.message : e);
        return NextResponse.json({ error: 'Retry' }, { status: 500 });
      }
    }
    if (userId) {
      const patch = { status: state.status, cancel_at_period_end: state.cancelAtPeriodEnd, current_period_end: state.periodEnd };
      // A refund sets the plan to canceled. A later "still active" notice from Square must not turn it back on.
      const live = state.status === 'active' || state.status === 'past_due' || state.status === 'incomplete';
      const players = admin.from('player_subscriptions').update(patch).eq('square_subscription_id', sub.id);
      const plans = admin.from('plan_subscriptions').update({ status: state.status, updated_at: new Date().toISOString() }).eq('square_subscription_id', sub.id);
      await (live ? players.neq('status', 'canceled') : players);
      await (live ? plans.neq('status', 'canceled') : plans);
    }
  }
  const refund = event.data?.object?.refund;
  if (event.type === 'refund.updated' && refund?.status === 'COMPLETED' && refund.payment_id) {
    await revokePaidPurchase(refund.payment_id, refund.amount_money?.amount);
  }
  return NextResponse.json({ ok: true });
}
