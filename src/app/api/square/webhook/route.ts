// POST /api/square/webhook: Square tells us a payment finished or was refunded.
// The signature is checked on the raw body before anything is read. Safe to receive twice.

import { NextRequest, NextResponse } from 'next/server';
import { verifyWebhookSignature } from '@/lib/square/client';
import { createAdminClient } from '@/lib/supabase/admin';
import { fulfilPayment } from '@/lib/payments/fulfil';

type SquareEvent = { type?: string; data?: { object?: { payment?: { id?: string; order_id?: string; status?: string }; refund?: { payment_id?: string; status?: string } } } };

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
    if (row) await fulfilPayment(row.id, pay.id);
  }
  const refund = event.data?.object?.refund;
  if (event.type === 'refund.updated' && refund?.status === 'COMPLETED' && refund.payment_id) {
    await admin.from('square_payments').update({ status: 'refunded' }).eq('square_payment_id', refund.payment_id);
  }
  return NextResponse.json({ ok: true });
}
