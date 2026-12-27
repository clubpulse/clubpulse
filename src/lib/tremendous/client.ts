/**
 * Tremendous (https://www.tremendous.com) gift card orders. SERVER-SIDE ONLY: the key never reaches a browser.
 *
 * Environment variables:
 *   TREMENDOUS_API_KEY            required. Without it (and the funding source) gift cards show "launching soon".
 *   TREMENDOUS_FUNDING_SOURCE_ID  required. The balance the cards are paid from.
 *   TREMENDOUS_API_BASE_URL       optional. Default https://api.tremendous.com/api/v2 (use the testflight URL to test).
 *   TREMENDOUS_CAMPAIGN_ID        optional. A campaign sets which brands the person can choose from.
 *   TREMENDOUS_PRODUCT_IDS        optional. Comma-separated product ids (Amazon, Greggs, Costa, Sports Direct, Uber Eats).
 *
 * The card is emailed by Tremendous to the person's SHIFTUP email. Never throws: a failure comes back as { ok: false }
 * so the caller can refund the Scores.
 */

export const TREMENDOUS_DEFAULT_BASE = 'https://api.tremendous.com/api/v2';

export type TremendousEnv = Record<string, string | undefined>;

export function isTremendousConfigured(env: TremendousEnv = process.env): boolean {
  return !!env.TREMENDOUS_API_KEY?.trim() && !!env.TREMENDOUS_FUNDING_SOURCE_ID?.trim();
}

export function tremendousBase(env: TremendousEnv = process.env): string {
  return (env.TREMENDOUS_API_BASE_URL?.trim() || TREMENDOUS_DEFAULT_BASE).replace(/\/+$/, '');
}

export type TremendousOrderInput = { externalId: string; amountGbp: number; name: string; email: string };
export type TremendousResult = { ok: true; orderId: string } | { ok: false; error: string };

/** The order body. Exported for tests. */
export function orderBody(input: TremendousOrderInput, env: TremendousEnv = process.env) {
  const products = (env.TREMENDOUS_PRODUCT_IDS ?? '').split(',').map((s) => s.trim()).filter(Boolean);
  const campaign = env.TREMENDOUS_CAMPAIGN_ID?.trim();
  return {
    external_id: input.externalId,
    payment: { funding_source_id: env.TREMENDOUS_FUNDING_SOURCE_ID },
    reward: {
      value: { denomination: input.amountGbp, currency_code: 'GBP' },
      delivery: { method: 'EMAIL' },
      recipient: { name: input.name, email: input.email },
      ...(campaign ? { campaign_id: campaign } : {}),
      ...(products.length ? { products } : {}),
    },
  };
}

export async function placeTremendousOrder(input: TremendousOrderInput, env: TremendousEnv = process.env): Promise<TremendousResult> {
  if (!isTremendousConfigured(env)) return { ok: false, error: 'not_configured' };
  try {
    const res = await fetch(`${tremendousBase(env)}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.TREMENDOUS_API_KEY}`,
        'Idempotency-Key': input.externalId,
      },
      body: JSON.stringify(orderBody(input, env)),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => null)) as { order?: { id?: string }; errors?: { message?: string } } | null;
    if (!res.ok) return { ok: false, error: `Tremendous ${res.status}${json?.errors?.message ? `: ${json.errors.message}` : ''}` };
    const id = json?.order?.id;
    return id ? { ok: true, orderId: id } : { ok: false, error: 'Tremendous returned no order id' };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Tremendous request failed' };
  }
}
