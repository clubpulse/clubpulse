// Square (UK) over plain fetch. Server only. Every key comes from the environment; nothing is hardcoded.
//
//   SQUARE_ACCESS_TOKEN            access token for the Square application
//   SQUARE_LOCATION_ID             the GBP location that takes payments
//   SQUARE_ENVIRONMENT             "sandbox" or "production" (default production)
//   SQUARE_WEBHOOK_SIGNATURE_KEY   signature key of the webhook subscription
//   SQUARE_WEBHOOK_URL             the exact notification URL registered in Square
//   SQUARE_PLAN_*                  subscription plan variation ids (see src/lib/payments/plans.ts)

import { createHmac, timingSafeEqual } from 'node:crypto';

const VERSION = '2025-10-16';

export const squareConfigured = (): boolean => !!process.env.SQUARE_ACCESS_TOKEN && !!process.env.SQUARE_LOCATION_ID;
const base = (): string => (process.env.SQUARE_ENVIRONMENT === 'sandbox' ? 'https://connect.squareupsandbox.com' : 'https://connect.squareup.com');

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${base()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.SQUARE_ACCESS_TOKEN}`, 'Square-Version': VERSION, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = (await res.json().catch(() => ({}))) as T & { errors?: { detail?: string; code?: string }[] };
  if (!res.ok) throw new Error(`Square ${res.status}: ${json.errors?.map((e) => e.code ?? e.detail).join(', ') || 'request failed'}`);
  return json;
}

export type PaymentLinkInput = {
  idempotencyKey: string;
  name: string;
  totalPence: number;
  redirectUrl: string;
  buyerEmail?: string | null;
  note?: string;
  /** Subscription plan variation id: makes the link start a monthly subscription. */
  subscriptionPlanId?: string;
};

export function buildPaymentLinkBody(i: PaymentLinkInput, locationId: string) {
  return {
    idempotency_key: i.idempotencyKey,
    order: {
      location_id: locationId,
      line_items: [{ name: i.name, quantity: '1', base_price_money: { amount: i.totalPence, currency: 'GBP' } }],
    },
    checkout_options: {
      redirect_url: i.redirectUrl,
      ask_for_shipping_address: false,
      ...(i.subscriptionPlanId ? { subscription_plan_id: i.subscriptionPlanId } : {}),
    },
    pre_populated_data: i.buyerEmail ? { buyer_email: i.buyerEmail } : undefined,
    payment_note: i.note,
  };
}

export async function createPaymentLink(i: PaymentLinkInput): Promise<{ url: string; orderId: string; linkId: string }> {
  const out = await call<{ payment_link: { id: string; url: string; order_id: string } }>('POST', '/v2/online-checkout/payment-links', buildPaymentLinkBody(i, process.env.SQUARE_LOCATION_ID as string));
  return { url: out.payment_link.url, orderId: out.payment_link.order_id, linkId: out.payment_link.id };
}

/** Same key for every retry of one of our payments, so Square returns the original refund instead of a second one. */
export function refundIdempotencyKey(paymentId: string): string {
  return `refund-${paymentId}`.slice(0, 45);
}

export async function refundPayment(paymentId: string, pence: number, idempotencyKey: string, reason: string): Promise<void> {
  await call('POST', '/v2/refunds', { idempotency_key: idempotencyKey, payment_id: paymentId, amount_money: { amount: pence, currency: 'GBP' }, reason });
}

export async function getInvoiceOrderId(invoiceId: string): Promise<string | null> {
  const out = await call<{ invoice?: { order_id?: string } }>('GET', `/v2/invoices/${encodeURIComponent(invoiceId)}`);
  return out.invoice?.order_id ?? null;
}

/** Ends a subscription at the end of the month already paid for. Square keeps it ACTIVE with a canceled_date until then. */
export async function cancelSubscription(subscriptionId: string): Promise<{ status?: string; canceled_date?: string | null; charged_through_date?: string | null }> {
  const out = await call<{ subscription?: { status?: string; canceled_date?: string | null; charged_through_date?: string | null } }>('POST', `/v2/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {});
  return out.subscription ?? {};
}

/** Square signs notificationUrl + rawBody with HMAC-SHA256 and sends it base64 in x-square-hmacsha256-signature. */
export function verifyWebhookSignature(rawBody: string, signature: string | null, key = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY, url = process.env.SQUARE_WEBHOOK_URL): boolean {
  if (!signature || !key || !url) return false;
  const expected = createHmac('sha256', key).update(url + rawBody).digest('base64');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
