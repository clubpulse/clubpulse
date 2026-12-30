import { readFileSync } from 'node:fs';
import { SCORES_PER_GBP, CASHOUT_MARGIN, cashoutPence, cashoutQuote, scoresToPence } from '@/lib/types/scores';
import { SCORES_PER_POUND, penceToScores, scoresToPence as checkoutScoresToPence } from '@/lib/payments/pricing';

describe('RC1 standard Scores rate (100 Scores = 1 pound)', () => {
  it('checkout and wallet helpers share one constant', () => {
    expect(SCORES_PER_POUND).toBe(SCORES_PER_GBP);
    expect(checkoutScoresToPence(1234)).toBe(scoresToPence(1234));
    expect(penceToScores(100)).toBe(100);
  });

  it('cash-out quote: gross = Scores/100 pounds, 20% margin, net 80%', () => {
    expect(cashoutQuote(500)).toEqual({ scores: 500, grossPence: 500, marginPence: 100, netPence: 400 });
    expect(cashoutQuote(10_000)).toEqual({ scores: 10_000, grossPence: 10_000, marginPence: 2_000, netPence: 8_000 });
    expect(CASHOUT_MARGIN).toBe(0.2);
  });

  it('quote keeps the existing rounding and always reconciles', () => {
    for (const s of [0, 1, 7, 99, 501, 1234, 99_999]) {
      const q = cashoutQuote(s);
      expect(q.netPence).toBe(cashoutPence(s));
      expect(q.grossPence).toBe(scoresToPence(s));
      expect(q.grossPence - q.marginPence).toBe(q.netPence);
      expect(q.marginPence).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('RC1 SQL and TypeScript agree', () => {
  const sql = readFileSync('supabase/migrations/20261229000001_scores_standard_rate_100.sql', 'utf8');
  it('the new migration restores 1p per Score and 0.008 cash-out, and does not touch charity or fee-offset defaults', () => {
    expect(sql).toMatch(/SCORES_TO_PENCE\s+CONSTANT\s+numeric\s*:=\s*1\b/i);
    expect(sql).toMatch(/CASHOUT_RATE\s+CONSTANT\s+numeric\s*:=\s*0\.008\b/i);
    expect(0.008).toBeCloseTo((1 - CASHOUT_MARGIN) / SCORES_PER_GBP, 10);
    expect(sql).not.toMatch(/ALTER TABLE\s+(public\.)?(charity_settings|club_fee_settings)/i);
    expect(sql).not.toMatch(/UPDATE\s+(public\.)?(charity_settings|club_fee_settings|scores_payments|scores_ledger)/i);
  });
});
