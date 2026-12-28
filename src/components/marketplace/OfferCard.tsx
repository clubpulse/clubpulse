'use client';

import { AppIcon } from '@/components/app/AppIcon';
import { formatScores } from '@/lib/utils/format';
import { extractOfferHeadline } from '@/lib/rewards/offerHeadline';
import { isRedeemedOneTimeOffer, usageForOffer } from '@/lib/rewards/offerUsage';
import type { MemberOfferView } from '@/lib/awin/promotions';

const PILL: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: '4px', minHeight: '22px', padding: '0 8px',
  borderRadius: '4px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em',
  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.28)', color: 'rgba(255,255,255,0.86)',
  fontVariantNumeric: 'tabular-nums',
};
const HEADLINE: React.CSSProperties = {
  margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '26px',
  lineHeight: 1.05, letterSpacing: 0, color: '#C6FF1A', fontVariantNumeric: 'tabular-nums',
};
const BRAND: React.CSSProperties = {
  margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '14px',
  lineHeight: 1.25, color: '#fff',
};
const SUB: React.CSSProperties = {
  margin: 0, fontSize: '12px', lineHeight: 1.35, color: 'rgba(255,255,255,0.78)',
  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
};
const USAGE: React.CSSProperties = {
  margin: 'auto 0 0', fontSize: '12px', lineHeight: 1.35, color: 'rgba(255,255,255,0.72)',
};

export function OfferCard({ offer, onOpen }: {
  offer: MemberOfferView;
  onOpen: () => void;
}) {
  const { headline, subtitle } = extractOfferHeadline(offer);
  const usage = usageForOffer(offer);
  const redeemed = isRedeemedOneTimeOffer(offer);
  const status = redeemed ? 'Redeemed' : offer.unlocked ? 'Unlocked' : `${formatScores(offer.scoreCost)} Scores`;

  return (
    <button
      type="button"
      className="offer-tile"
      data-unlocked={offer.unlocked ? 'true' : 'false'}
      data-redeemed={redeemed ? 'true' : 'false'}
      onClick={onOpen}
      aria-label={`${offer.advertiserName}. ${headline}. ${status}. ${usage.usageLabel}`}
    >
      <span style={{ ...PILL, color: redeemed ? 'rgba(255,255,255,0.78)' : offer.unlocked ? '#C6FF1A' : PILL.color, borderColor: offer.unlocked && !redeemed ? 'rgba(198,255,26,0.5)' : undefined }}>
        {(offer.unlocked || redeemed) && <AppIcon name="check" size={12} draw={false} />}
        {status}
      </span>
      <span className="offer-tile-headline" style={HEADLINE}>{headline}</span>
      <span style={BRAND}>{offer.advertiserName}</span>
      {subtitle ? <span style={SUB}>{subtitle}</span> : null}
      <span className="offer-tile-usage" style={USAGE}>{usage.usageLabel}</span>
    </button>
  );
}
