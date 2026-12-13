import { priceCheckout, pounds, type Promo } from '@/lib/payments/pricing';

/**
 * Itemised order: base -> minus 20% verified club -> minus promo code -> minus Scores (500 = 1 pound).
 * Uses the same pure function as the server, so what is shown is what is charged.
 */
export function OrderBreakdown({
  basePence,
  verifiedClubMember,
  clubDiscountApplies = true,
  promo,
  promoLabel,
  scoresToSpend,
  scoresBalance,
  tone = 'dark',
}: {
  basePence: number;
  verifiedClubMember: boolean;
  clubDiscountApplies?: boolean;
  promo?: Promo | null;
  promoLabel?: string;
  scoresToSpend?: number;
  scoresBalance?: number;
  tone?: 'dark' | 'light';
}) {
  const b = priceCheckout({ basePence, verifiedClubMember, clubDiscountApplies, promo, scoresToSpend, scoresBalance });
  const muted = tone === 'dark' ? 'rgba(255,255,255,.75)' : 'rgba(10,16,36,.7)';
  const rows: [string, string][] = [['Price', pounds(b.basePence)]];
  if (verifiedClubMember && clubDiscountApplies) rows.push(['Verified club member, 20% off', `-${pounds(b.clubDiscountPence)}`]);
  if (promo) rows.push([promoLabel ? `Promo code ${promoLabel}` : 'Promo code', `-${pounds(b.promoDiscountPence)}`]);
  if (b.scoresDiscountPence > 0) rows.push([`${b.scoresUsed} Scores (500 = £1)`, `-${pounds(b.scoresDiscountPence)}`]);
  return (
    <dl aria-label="Order breakdown" style={{ margin: 0, display: 'grid', gap: 4, fontSize: 13, textAlign: 'left' }}>
      {rows.map(([k, v]) => (
        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, color: muted }}>
          <dt>{k}</dt>
          <dd style={{ margin: 0 }}>{v}</dd>
        </div>
      ))}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontWeight: 800, borderTop: `1px solid ${muted}`, paddingTop: 6, marginTop: 2 }}>
        <dt>Total</dt>
        <dd style={{ margin: 0 }}>{pounds(b.totalPence)}</dd>
      </div>
    </dl>
  );
}
