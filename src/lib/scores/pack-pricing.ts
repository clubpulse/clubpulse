/**
 * Club-funded Scores pack pricing (RC2, owner decision: GBP 5 per 500 Scores).
 *
 * The server is the only authority on what a pack costs. Nothing a browser sends (price, quantity, Scores amount)
 * is ever used: checkout takes a pack id, reads the pack's Scores amount from the catalogue and derives the price here.
 * The catalogue's own price_pence column is informational (kept in step by a reviewed migration) and is never charged.
 *
 * 500 pence per 500 Scores is 1p per Score, the same as the standard conversion (100 Scores = 1 pound). Pack quantities
 * are unchanged. Every pack is the same price per 500 Scores: there is no volume discount until the owner decides one.
 */

export const SCORES_PER_PACK_UNIT = 500;
export const PACK_PRICE_PENCE_PER_UNIT = 500;

/** Packs are sold in whole units of 500 Scores. Anything else cannot be priced and is refused. */
export function isSellablePackAmount(scoresAmount: unknown): scoresAmount is number {
  return typeof scoresAmount === 'number'
    && Number.isInteger(scoresAmount)
    && scoresAmount > 0
    && scoresAmount % SCORES_PER_PACK_UNIT === 0;
}

/** Price in whole pence for a pack of this many Scores, or null when the amount cannot be priced. */
export function packPricePence(scoresAmount: unknown): number | null {
  if (!isSellablePackAmount(scoresAmount)) return null;
  return (scoresAmount / SCORES_PER_PACK_UNIT) * PACK_PRICE_PENCE_PER_UNIT;
}

/** Returns the pack with its price replaced by the server-derived price, or null when it cannot be priced. */
export function withPolicyPrice<T extends { scores_amount: number; price_pence: number }>(pack: T): T | null {
  const price = packPricePence(pack.scores_amount);
  return price === null ? null : { ...pack, price_pence: price };
}

/**
 * Checks a completed Stripe Checkout Session against the purchase row created for it. The row, written server-side when the
 * session was created, is what the club agreed to pay: a session created before a price change is honoured at its own price,
 * and a session whose amount, currency or Scores differ from its row is never credited.
 */
export function checkoutMatchesPurchase(
  session: { amount_total: number | null; currency: string | null; metadata?: Record<string, string> | null },
  purchase: { price_pence: number; scores_amount: number },
): { ok: true } | { ok: false; reason: string } {
  if (session.amount_total !== purchase.price_pence) return { ok: false, reason: 'amount_mismatch' };
  if ((session.currency ?? '').toLowerCase() !== 'gbp') return { ok: false, reason: 'currency_mismatch' };
  const claimed = session.metadata?.scores_amount;
  if (claimed !== undefined && claimed !== String(purchase.scores_amount)) return { ok: false, reason: 'scores_mismatch' };
  return { ok: true };
}
