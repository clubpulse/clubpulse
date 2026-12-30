import { readFileSync } from 'fs';
import { join } from 'path';
import { feeBreakdown, ledgerTotals, paidRevenuePence, parseCoachPrice, priceCheckout, scoresToPence, groupCanRun, groupIsFull } from '@/lib/payments/pricing';

describe('priceCheckout', () => {
  it('applies club, then promo, then Scores, in that order', () => {
    // 999 -> club 20% = 200 off (799) -> promo 10% of 799 = 80 off (719) -> 250 Scores = 250p off (469)
    const r = priceCheckout({ basePence: 999, verifiedClubMember: true, clubDiscountApplies: true, promo: { kind: 'percent', percent: 10 }, scoresToSpend: 250 });
    expect(r).toMatchObject({ clubDiscountPence: 200, promoDiscountPence: 80, scoresDiscountPence: 250, scoresUsed: 250, totalPence: 469 });
  });
  it('ignores the club saving unless the member is verified', () => {
    expect(priceCheckout({ basePence: 1000, verifiedClubMember: false, clubDiscountApplies: true }).totalPence).toBe(1000);
  });
  it('ignores the club saving on products it does not cover', () => {
    expect(priceCheckout({ basePence: 1000, verifiedClubMember: true, clubDiscountApplies: false }).totalPence).toBe(1000);
  });
  it('never goes below zero and only takes the Scores it needs', () => {
    const r = priceCheckout({ basePence: 300, verifiedClubMember: false, clubDiscountApplies: false, scoresToSpend: 5000, scoresBalance: 5000 });
    expect(r.totalPence).toBe(0);
    expect(r.scoresDiscountPence).toBe(300);
    expect(r.scoresUsed).toBe(300);
  });
  it('cannot spend more Scores than the balance', () => {
    const r = priceCheckout({ basePence: 1000, verifiedClubMember: false, clubDiscountApplies: false, scoresToSpend: 5000, scoresBalance: 500 });
    expect(r).toMatchObject({ scoresUsed: 500, scoresDiscountPence: 500, totalPence: 500 });
  });
  it('caps a fixed promo at what is left', () => {
    expect(priceCheckout({ basePence: 500, verifiedClubMember: false, clubDiscountApplies: false, promo: { kind: 'fixed', pence: 900 } }).totalPence).toBe(0);
  });
  it('converts 100 Scores to one pound (standard rate, 1 Score = 1p)', () => {
    expect(scoresToPence(100)).toBe(100);
    expect(scoresToPence(500)).toBe(500);
    expect(scoresToPence(499)).toBe(499);
  });
});

describe('stacking', () => {
  it('stacks club, percent promo and Scores on a 24.99 plan', () => {
    // 2499 -> club 20% = 500 (1999) -> promo 25% of 1999 = 500 (1499) -> 500 Scores = 500p (999)
    const r = priceCheckout({ basePence: 2499, verifiedClubMember: true, clubDiscountApplies: true, promo: { kind: 'percent', percent: 25 }, scoresToSpend: 500, scoresBalance: 500 });
    expect(r).toMatchObject({ clubDiscountPence: 500, promoDiscountPence: 500, scoresDiscountPence: 500, totalPence: 999 });
  });
  it('a fixed promo comes off after the club saving, not instead of it', () => {
    const r = priceCheckout({ basePence: 1000, verifiedClubMember: true, clubDiscountApplies: true, promo: { kind: 'fixed', pence: 300 } });
    expect(r).toMatchObject({ clubDiscountPence: 200, promoDiscountPence: 300, totalPence: 500 });
  });
  it('floors at 0.00 when all three stack past the price', () => {
    const r = priceCheckout({ basePence: 1000, verifiedClubMember: true, clubDiscountApplies: true, promo: { kind: 'percent', percent: 50 }, scoresToSpend: 10000, scoresBalance: 10000 });
    expect(r.totalPence).toBe(0);
    expect(r.clubDiscountPence + r.promoDiscountPence + r.scoresDiscountPence).toBe(1000);
  });
  it('checkout never lets a promo switch the club saving off', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/payments/checkout.ts'), 'utf8');
    expect(src).toMatch(/const clubOn = !!verified && clubDiscountApplies;/);
    expect(src).not.toMatch(/\.stacks/);
  });
});

describe('feeBreakdown on a 30 pound session', () => {
  it('coach pays 100 percent by default', () => {
    expect(feeBreakdown(3000, 'coach_100')).toMatchObject({ feePence: 150, payerPaysPence: 3000, coachReceivesPence: 2850 });
  });
  it('splits the fee 50 / 50', () => {
    expect(feeBreakdown(3000, 'split_50_50')).toMatchObject({ payerPaysPence: 3075, coachReceivesPence: 2925 });
  });
  it('lets the parent or player pay 100 percent', () => {
    expect(feeBreakdown(3000, 'payer_100')).toMatchObject({ payerPaysPence: 3150, coachReceivesPence: 3000 });
  });
  it('always adds up to the fee', () => {
    for (const mode of ['coach_100', 'split_50_50', 'payer_100'] as const) {
      const b = feeBreakdown(1234, mode);
      expect(b.payerPaysPence - b.coachReceivesPence).toBe(b.feePence);
    }
  });
});

describe('parseCoachPrice', () => {
  it('enforces the 10 pound floor', () => {
    expect(parseCoachPrice('9.99')).toEqual({ ok: false, error: 'The minimum price is £10.00.' });
    expect(parseCoachPrice('£25')).toEqual({ ok: true, pence: 2500 });
  });
  it('rejects nonsense', () => {
    expect(parseCoachPrice('abc').ok).toBe(false);
  });
});

describe('30-day revenue', () => {
  it('leaves out a paid row that is still waiting to be refunded', () => {
    const rows = [
      { total_pence: 999, breakdown: {} },
      { total_pence: 1499, breakdown: { refund_pending: true, refund_error: 'square down' } },
      { total_pence: 500, breakdown: { refund_pending: false } },
    ];
    expect(paidRevenuePence(rows)).toBe(1499);
  });
});

describe('ledger and groups', () => {
  it('totals each state', () => {
    expect(ledgerTotals([{ state: 'pending', amount_pence: 100 }, { state: 'pending', amount_pence: 50 }, { state: 'paid', amount_pence: 900 }])).toEqual({ pending: 150, available: 0, paid: 900 });
  });
  it('knows when a small group can run or is full', () => {
    expect(groupCanRun({ paid: 3, minPlayers: 4, maxPlayers: 6 })).toBe(false);
    expect(groupCanRun({ paid: 4, minPlayers: 4, maxPlayers: 6 })).toBe(true);
    expect(groupIsFull({ paid: 6, minPlayers: 4, maxPlayers: 6 })).toBe(true);
  });
});
