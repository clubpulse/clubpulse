// Standard conversion, owner-approved (RC1): 100 Scores = £1, so 1 Score = 1p. Charity rates, club fee-offset rates, reward
// prices, earning rates, joining bonuses and club-funded pack prices are separate and are NOT derived from this constant.
export const SCORES_PER_GBP = 100;

// SHIFTUP keeps 20% when a club cashes out Scores taken through Scores Pay.
export const CASHOUT_MARGIN = 0.2;
export const MIN_CASHOUT_SCORES = 500;

/** Face value of Scores in pence at the app-wide rate. */
export function scoresToPence(scores: number): number {
  return Math.floor((scores * 100) / SCORES_PER_GBP);
}

/** What a club receives, in pence, for cashing out Scores (face value less the margin). */
export function cashoutPence(scores: number): number {
  return Math.floor(((scores * 100) / SCORES_PER_GBP) * (1 - CASHOUT_MARGIN));
}

export type CashoutQuote = { scores: number; grossPence: number; marginPence: number; netPence: number };

/**
 * What a new cash-out is worth, shown to the club before it confirms: gross value at the standard rate, the 20% margin,
 * and the net amount paid. Net uses cashoutPence so rounding is exactly the existing rule (floor). Queued or historical
 * cash-outs are never re-quoted with this.
 */
export function cashoutQuote(scores: number): CashoutQuote {
  const s = Math.max(0, Math.floor(scores));
  const grossPence = scoresToPence(s);
  const netPence = cashoutPence(s);
  return { scores: s, grossPence, marginPence: grossPence - netPence, netPence };
}

export type ScoresWallet = {
  id:              string;
  user_id:         string;
  flexi_balance:   number;
  reward_balance:  number;
  lifetime_earned: number;
  updated_at:      string;
};

export type WalletTransactionKind =
  | 'performance'
  | 'steps'
  | 'shopping'
  | 'volunteering'
  | 'redemption';

// Derived from performances / steps_log / awin_transactions / volunteer_sessions / reward_redemptions;
// there is no ledger table. Positive amount = earned, negative = spent.
export type WalletTransaction = {
  id:          string;
  kind:        WalletTransactionKind;
  title:       string;
  amount:      number;
  occurred_at: string;
};

export function totalBalance(wallet: Pick<ScoresWallet, 'flexi_balance' | 'reward_balance'> | null): number {
  return (wallet?.flexi_balance ?? 0) + (wallet?.reward_balance ?? 0);
}
