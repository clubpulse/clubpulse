'use client';

import { AppIcon } from '@/components/app/AppIcon';
import { formatScores } from '@/lib/utils/format';
import { extractOfferHeadline } from '@/lib/rewards/offerHeadline';
import type { MemberOfferView } from '@/lib/awin/promotions';

const PILL: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '4px', minHeight: '22px', padding: '0 8px',
  borderRadius: '999px', fontSize: '11px', fontWeight: 700, letterSpacing: '0.02em',
  background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.78)',
};
const HEADLINE: React.CSSProperties = {
  margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '26px',
  lineHeight: 1.05, letterSpacing: '-0.03em', color: '#C6FF1A',
};
const BRAND: React.CSSProperties = {
  margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '14px',
  lineHeight: 1.25, color: '#fff',
};
const SUB: React.CSSProperties = {
  margin: 0, fontSize: '12px', lineHeight: 1.35, color: 'rgba(255,255,255,0.62)',
  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
};

export function OfferCard({ offer, onOpen }: {
  offer: MemberOfferView;
  onOpen: () => void;
}) {
  const { headline, subtitle } = extractOfferHeadline(offer);

  return (
    <button
      type="button"
      className="offer-tile"
      data-unlocked={offer.unlocked ? 'true' : 'false'}
      onClick={onOpen}
      aria-label={`${offer.advertiserName}. ${headline}. ${offer.unlocked ? 'Unlocked' : `${formatScores(offer.scoreCost)} Scores`}`}
    >
      <span style={{ ...PILL, color: offer.unlocked ? '#C6FF1A' : PILL.color }}>
        {offer.unlocked && <AppIcon name="check" size={12} draw={false} />}
        {offer.unlocked ? 'Unlocked' : `${formatScores(offer.scoreCost)} Scores`}
      </span>
      <span style={HEADLINE}>{headline}</span>
      <span style={BRAND}>{offer.advertiserName}</span>
      {subtitle ? <span style={SUB}>{subtitle}</span> : null}
    </button>
  );
}
