'use client';

import { AppIcon } from '@/components/app/AppIcon';
import { formatScores } from '@/lib/utils/format';
import { extractOfferHeadline } from '@/lib/rewards/offerHeadline';
import { isRedeemedOneTimeOffer, usageForOffer } from '@/lib/rewards/offerUsage';
import type { MemberOfferView } from '@/lib/awin/promotions';

const PILL: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px', minHeight: '28px', padding: '0 10px',
  borderRadius: '4px', fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', width: 'max-content',
  background: '#F5F4EF', border: '1px solid rgba(16,18,17,0.22)', color: '#101211',
  fontVariantNumeric: 'tabular-nums',
};

function offerIcon(offer: MemberOfferView): string {
  const text = `${offer.title} ${offer.advertiserName}`.toLowerCase();
  if (/pad|glove|helmet|protect/.test(text)) return 'shield';
  if (/bat|kit/.test(text)) return 'bat';
  if (/shoe|footwear|boot/.test(text)) return 'shoe';
  if (/wear|shirt|clothing|apparel/.test(text)) return 'shirt';
  if (/nutrition|supplement|food/.test(text)) return 'flame';
  return 'card';
}
const HEADLINE: React.CSSProperties = {
  margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '26px',
  lineHeight: 1.05, letterSpacing: 0, color: '#101211', fontVariantNumeric: 'tabular-nums',
};
const BRAND: React.CSSProperties = {
  margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: '14px',
  lineHeight: 1.25, color: '#101211',
};
const SUB: React.CSSProperties = {
  margin: 0, fontSize: '12px', lineHeight: 1.35, color: '#3d4440',
  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
};
const USAGE: React.CSSProperties = {
  margin: 'auto 0 0', fontSize: '12px', lineHeight: 1.35, color: '#5c6560',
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
      <span className="offer-tile-mark" aria-hidden="true">
        <AppIcon name={offerIcon(offer)} size={26} draw={false} stroke={1.9} />
      </span>
      <span className="offer-tile-copy">
        <span style={BRAND}>{offer.advertiserName}</span>
        {subtitle ? <span style={SUB}>{subtitle}</span> : null}
        <span className="offer-tile-usage" style={USAGE}>{usage.usageLabel}</span>
      </span>
      <span className="offer-tile-value">
        <span className="offer-tile-headline" style={HEADLINE}>{headline}</span>
        <span style={{ ...PILL, color: redeemed ? '#3d4440' : '#101211', borderColor: offer.unlocked && !redeemed ? '#10251E' : undefined }}>
          {(offer.unlocked || redeemed) && <AppIcon name="check" size={12} draw={false} />}
          {status}
        </span>
      </span>
    </button>
  );
}
