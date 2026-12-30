// Pure money rules for checkout, the coaching marketplace and small-group sessions.
// All amounts are whole pence. No database, no Square here, so it can be tested.

import { SCORES_PER_GBP } from '@/lib/types/scores';

/** Standard conversion (owner decision, RC1): 100 Scores = 1 pound, so 1 Score = 1p. One source: SCORES_PER_GBP. */
export const SCORES_PER_POUND = SCORES_PER_GBP;
export const CLUB_MEMBER_DISCOUNT_PERCENT = 20;
export const MARKETPLACE_FEE_PERCENT = 5;
/** Coaches cannot price a review or session below this. */
export const COACH_MIN_PRICE_PENCE = 1000;

export const pounds = (pence: number): string => `£${(pence / 100).toFixed(2)}`;
export const scoresToPence = (scores: number): number => Math.floor(Math.max(0, scores) / (SCORES_PER_POUND / 100));
export const penceToScores = (pence: number): number => Math.max(0, pence) * (SCORES_PER_POUND / 100);

export type Promo = { kind: 'percent'; percent: number } | { kind: 'fixed'; pence: number };

export type PriceInput = {
  basePence: number;
  /** True when the buyer has a verified club membership (club_memberships.status = 'verified'). */
  verifiedClubMember: boolean;
  /** The 20% saving only applies to some products; callers say which. */
  clubDiscountApplies: boolean;
  promo?: Promo | null;
  /** Scores the buyer wants to spend. */
  scoresToSpend?: number;
  scoresBalance?: number;
};

export type PriceBreakdown = {
  basePence: number;
  clubDiscountPence: number;
  promoDiscountPence: number;
  scoresDiscountPence: number;
  scoresUsed: number;
  totalPence: number;
};

/**
 * base -> minus 20% verified club -> minus promo code -> minus Scores (100 = 1 pound), never below 0.
 * Each step works on what is left after the one before, in exactly that order.
 */
export function priceCheckout(input: PriceInput): PriceBreakdown {
  const base = Math.max(0, Math.round(input.basePence));
  let left = base;

  const clubDiscountPence = input.verifiedClubMember && input.clubDiscountApplies ? Math.round((left * CLUB_MEMBER_DISCOUNT_PERCENT) / 100) : 0;
  left -= clubDiscountPence;

  let promoDiscountPence = 0;
  const promo = input.promo;
  if (promo) {
    const raw = promo.kind === 'percent' ? Math.round((left * Math.min(Math.max(promo.percent, 0), 100)) / 100) : Math.max(0, Math.round(promo.pence));
    promoDiscountPence = Math.min(raw, left);
    left -= promoDiscountPence;
  }

  const wanted = Math.max(0, Math.floor(input.scoresToSpend ?? 0));
  const owned = input.scoresBalance === undefined ? wanted : Math.max(0, Math.floor(input.scoresBalance));
  const usable = Math.min(wanted, owned);
  const scoresDiscountPence = Math.min(scoresToPence(usable), left);
  // Only take the Scores that were actually needed.
  const scoresUsed = Math.min(usable, penceToScores(scoresDiscountPence));
  left -= scoresDiscountPence;

  return { basePence: base, clubDiscountPence, promoDiscountPence, scoresDiscountPence, scoresUsed, totalPence: Math.max(0, left) };
}

// ---------------------------------------------------------------------------
// Coaching marketplace: the 5% SHIFTUP fee and who pays it

export type FeeMode = 'coach_100' | 'split_50_50' | 'payer_100';
export const FEE_MODES: FeeMode[] = ['coach_100', 'split_50_50', 'payer_100'];
export const DEFAULT_FEE_MODE: FeeMode = 'coach_100';
export const isFeeMode = (v: unknown): v is FeeMode => FEE_MODES.includes(v as FeeMode);

export type FeeBreakdown = {
  coachPricePence: number;
  /** 5% of the coach price. */
  feePence: number;
  payerFeePence: number;
  coachFeePence: number;
  /** What the parent or player is charged. */
  payerPaysPence: number;
  /** What the coach receives. */
  coachReceivesPence: number;
};

export function feeBreakdown(coachPricePence: number, mode: FeeMode): FeeBreakdown {
  const price = Math.max(0, Math.round(coachPricePence));
  const feePence = Math.round((price * MARKETPLACE_FEE_PERCENT) / 100);
  const payerFeePence = mode === 'coach_100' ? 0 : mode === 'payer_100' ? feePence : Math.floor(feePence / 2);
  const coachFeePence = feePence - payerFeePence;
  return { coachPricePence: price, feePence, payerFeePence, coachFeePence, payerPaysPence: price + payerFeePence, coachReceivesPence: price - coachFeePence };
}

export const FEE_MODE_LABEL: Record<FeeMode, string> = {
  coach_100: 'Coach pays 100%',
  split_50_50: '50 / 50 Split',
  payer_100: 'Parent/Player pays 100%',
};

export type PriceCheck = { ok: true; pence: number } | { ok: false; error: string };

/** Parses a price typed in pounds and enforces the minimum. */
export function parseCoachPrice(input: unknown): PriceCheck {
  const n = typeof input === 'number' ? input : Number(String(input ?? '').replace(/[£,\s]/g, ''));
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: 'Enter a price in pounds.' };
  const pence = Math.round(n * 100);
  if (pence < COACH_MIN_PRICE_PENCE) return { ok: false, error: `The minimum price is ${pounds(COACH_MIN_PRICE_PENCE)}.` };
  if (pence > 100000) return { ok: false, error: 'That price is too high. Check the amount.' };
  return { ok: true, pence };
}

// Suggested UK guide bands, shown quietly beside the price field. They are a guide, not a cap.
export const SUGGESTED_BANDS = {
  analysis: { label: 'Analysis review', minPence: 1000, maxPence: 2500 },
  one_to_one: { label: '1-to-1 coaching', minPence: 2500, maxPence: 5500 },
} as const;
export type SheetKind = keyof typeof SUGGESTED_BANDS;

// ---------------------------------------------------------------------------
// Payout ledger: where a coach's money sits

export type LedgerState = 'pending' | 'available' | 'paid';
export function ledgerTotals(rows: { state: LedgerState; amount_pence: number }[]): Record<LedgerState, number> {
  const t: Record<LedgerState, number> = { pending: 0, available: 0, paid: 0 };
  for (const r of rows) t[r.state] += r.amount_pence;
  return t;
}

// ---------------------------------------------------------------------------
// Small-group sessions: price set by SHIFTUP Admin only

/** A small-group session runs only if enough players have paid; otherwise everyone is refunded. */
export type GroupFill = { paid: number; minPlayers: number; maxPlayers: number };
export const groupIsFull = (f: GroupFill): boolean => f.paid >= f.maxPlayers;
export const groupCanRun = (f: GroupFill): boolean => f.paid >= f.minPlayers;

/** True when the row is still waiting for a refund of a purchase that was not granted. */
export function refundIsPending(breakdown: unknown): boolean {
  return !!breakdown && typeof breakdown === 'object' && !Array.isArray(breakdown) && (breakdown as { refund_pending?: unknown }).refund_pending === true;
}

/**
 * Square revenue from rows already limited to status paid. A charge with refund_pending was refused
 * and is not revenue, including while the database still rejects status refund_failed and the row stays paid.
 */
export function paidRevenuePence(rows: { total_pence?: number | null; breakdown?: unknown }[]): number {
  return rows.reduce((sum, row) => sum + (refundIsPending(row.breakdown) ? 0 : Math.max(0, row.total_pence ?? 0)), 0);
}
