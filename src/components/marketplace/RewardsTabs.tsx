'use client';

import { useCallback, useState } from 'react';
import { AppIcon } from '@/components/app/AppIcon';
import { OfferCard } from '@/components/marketplace/OfferCard';
import { OfferUnlockSheet } from '@/components/marketplace/OfferUnlockSheet';
import { RedeemButton } from '@/components/marketplace/RedeemButton';
import { formatScores } from '@/lib/utils/format';
import type { RewardsCatalogue } from '@/lib/marketplace/service';
import type { MemberOfferView } from '@/lib/awin/promotions';
import { splitMemberOffers } from '@/lib/rewards/offerUsage';
import { CASHBACK_SOON_NOTE, CLUB_ADMIN_NOTE, GIFT_SOON_NOTE, OFFERS_EMPTY_NOTE } from '@/lib/rewards/v1';

type Tab = 'offers' | 'cashback' | 'gift';
const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'offers', label: 'Offers' },
  { key: 'cashback', label: 'Cashback' },
  { key: 'gift', label: 'Gift Cards' },
];

const CARD: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px', borderRadius: '16px', background: '#121A36', border: '1px solid rgba(255,255,255,0.12)' };
const H3: React.CSSProperties = { margin: 0, fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '16px', color: '#fff' };
const P: React.CSSProperties = { margin: 0, fontSize: '13px', lineHeight: 1.45, color: 'rgba(255,255,255,0.72)' };
const COST: React.CSSProperties = { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '22px', color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' };

/** The V1 Rewards screen: Offers, Cashback, Gift Cards. No cash out. Same three tabs and words on the phone. */
export function RewardsTabs({ catalogue, offers, offersEmptyNote, initialTab = 'offers' }: {
  catalogue: RewardsCatalogue;
  offers: MemberOfferView[];
  offersEmptyNote: string | null;
  initialTab?: Tab;
}) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [liveOffers, setLiveOffers] = useState(offers);
  const [balance, setBalance] = useState(catalogue.balance);
  const [openId, setOpenId] = useState<number | null>(null);
  const { canEarn, giftCards, cashback } = catalogue;
  const openOffer = liveOffers.find((o) => o.promotionId === openId) ?? null;
  const closeOffer = useCallback(() => setOpenId(null), []);
  const { active: activeOffers, redeemed: redeemedOffers } = splitMemberOffers(liveOffers);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: "'Inter', sans-serif" }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '24px', color: '#fff', margin: 0 }}>Rewards</h1>
          <p style={{ ...P, marginTop: '2px' }}>Spend your Scores on offers, cashback and gift cards.</p>
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#C6FF1A', fontWeight: 700, fontSize: '14px' }}>
          <AppIcon name="coins" size={18} />{formatScores(balance)} Scores
        </span>
      </div>

      {!canEarn && <p style={{ ...P, padding: '12px 14px', borderRadius: '12px', background: '#121A36', border: '1px solid rgba(240,226,190,0.3)', color: '#F0E2BE' }}>{CLUB_ADMIN_NOTE}</p>}

      <div role="tablist" style={{ display: 'flex', gap: '6px', padding: '4px', borderRadius: '999px', background: '#121A36', alignSelf: 'flex-start' }}>
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} type="button" onClick={() => setTab(t.key)}
            style={{ minHeight: '40px', padding: '0 18px', borderRadius: '999px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '14px',
              background: tab === t.key ? '#C6FF1A' : 'transparent', color: tab === t.key ? '#0A1024' : 'rgba(255,255,255,0.8)' }}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'offers' && (
        liveOffers.length === 0 ? (
          <div style={{ ...CARD, maxWidth: '520px' }}>
            <h3 style={H3}>Offers</h3>
            <p style={P}>{offersEmptyNote ?? OFFERS_EMPTY_NOTE}</p>
          </div>
        ) : (
          <>
            {activeOffers.length > 0 && (
              <div className="offers-tile-grid" data-offers-section="active">
                {activeOffers.map((o) => (
                  <OfferCard key={o.promotionId} offer={o} onOpen={() => setOpenId(o.promotionId)} />
                ))}
              </div>
            )}
            {redeemedOffers.length > 0 && (
              <section className="offers-redeemed" data-offers-section="redeemed">
                <h2 className="offers-redeemed-title">Redeemed ({redeemedOffers.length})</h2>
                <div className="offers-tile-grid">
                  {redeemedOffers.map((o) => (
                    <OfferCard key={o.promotionId} offer={o} onOpen={() => setOpenId(o.promotionId)} />
                  ))}
                </div>
              </section>
            )}
            {openOffer && (
              <OfferUnlockSheet
                offer={openOffer}
                balance={balance}
                onClose={closeOffer}
                onUnlocked={(next, nextBalance) => {
                  setBalance(nextBalance);
                  setLiveOffers((cur) => cur.map((x) => (x.promotionId === next.promotionId ? next : x)));
                }}
              />
            )}
          </>
        )
      )}

      {tab === 'cashback' && (
        <div style={{ ...CARD, maxWidth: '520px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AppIcon name="card" size={22} style={{ color: '#2DD4BF' }} />
            <h3 style={H3}>Instant UK cashback</h3>
          </div>
          {cashback.enabled && cashback.url ? (
            <>
              <p style={P}>Earn cashback when you shop with UK retailers. It is separate from your Scores.</p>
              <a href={cashback.url} target="_blank" rel="noopener noreferrer sponsored"
                style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: '44px', padding: '0 20px', borderRadius: '999px', background: '#C6FF1A', color: '#0A1024', fontWeight: 700, fontSize: '14px', textDecoration: 'none' }}>
                Open cashback
              </a>
            </>
          ) : (
            <p style={P}>{CASHBACK_SOON_NOTE} Keep earning Scores in the meantime.</p>
          )}
        </div>
      )}

      {tab === 'gift' && (
        <>
          <p style={P}>UK e-gift cards for Amazon, Greggs, Costa, Sports Direct, Uber Eats and more. We email your card.</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
            {giftCards.map((g) => (
              <div key={g.slug} style={CARD}>
                <h3 style={H3}>{`\u00A3${g.valueGbp} e-gift card`}</h3>
                <span style={COST}>{formatScores(g.cost)} Scores</span>
                <RedeemButton kind="gift" rewardId={g.id} title={`\u00A3${g.valueGbp} e-gift card`} cost={g.cost} balance={balance} available={g.available} unavailableNote={GIFT_SOON_NOTE} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
