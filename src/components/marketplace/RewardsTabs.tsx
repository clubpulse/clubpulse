'use client';

import { useCallback, useState } from 'react';
import { AppIcon } from '@/components/app/AppIcon';
import { OfferCard } from '@/components/marketplace/OfferCard';
import { OfferUnlockSheet } from '@/components/marketplace/OfferUnlockSheet';
import { RedeemButton } from '@/components/marketplace/RedeemButton';
import { formatScores } from '@/lib/utils/format';
import type { RewardsCatalogue } from '@/lib/marketplace/service';
import type { MemberOfferView } from '@/lib/awin/promotions';
import '@/components/phase09b/p9b.css';
import '@/components/v8/v8.css';
import '@/components/v8/v8-ivory.css';
import { splitMemberOffers } from '@/lib/rewards/offerUsage';
import { CASHBACK_SOON_NOTE, CLUB_ADMIN_NOTE, GIFT_SOON_NOTE, OFFERS_ACTIVE_EMPTY_NOTE, OFFERS_EMPTY_NOTE, REDEEMED_EMPTY_NOTE } from '@/lib/rewards/v1';

type Tab = 'offers' | 'cashback' | 'gift' | 'redeemed';
const TABS: Array<{ key: Tab; label: string }> = [
  { key: 'offers', label: 'Offers' },
  { key: 'cashback', label: 'Cashback' },
  { key: 'gift', label: 'Gift Cards' },
  { key: 'redeemed', label: 'Redeemed' },
];

/** The V1 Rewards screen: Offers, Cashback, Gift Cards, Redeemed. No cash out. Same four tabs and words on the phone. */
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
  const sheetOpen = !!openOffer && (tab === 'offers' || tab === 'redeemed');

  return (
    <div className="p9b wide">
      <div className="p9b-head" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <p className="v8-eyebrow">Wallet</p>
          <h1>Rewards</h1>
          <p>Spend your Scores on offers, cashback and gift cards. 100 Scores = £1.</p>
        </div>
        <span className="p9b-balance" aria-label={`${formatScores(balance)} Scores ready to spend`}>
          <AppIcon name="coins" size={18} />{formatScores(balance)} <small>Scores</small>
        </span>
      </div>

      {!canEarn && <p className="p9b-notice">{CLUB_ADMIN_NOTE}</p>}

      <div role="tablist" className="rewards-tabs">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={tab === t.key} type="button" onClick={() => setTab(t.key)} className="rewards-tab">
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'offers' && (
        liveOffers.length === 0 ? (
          <div className="p9b-plate" style={{ maxWidth: 520 }}>
            <h3>Offers</h3>
            <p>{offersEmptyNote ?? OFFERS_EMPTY_NOTE}</p>
          </div>
        ) : activeOffers.length === 0 ? (
          <div className="p9b-plate" style={{ maxWidth: 520 }}>
            <h3>Offers</h3>
            <p>{OFFERS_ACTIVE_EMPTY_NOTE}</p>
          </div>
        ) : (
          <div className="offers-tile-grid" data-offers-section="active">
            {activeOffers.map((o) => (
              <OfferCard key={o.promotionId} offer={o} onOpen={() => setOpenId(o.promotionId)} />
            ))}
          </div>
        )
      )}

      {tab === 'redeemed' && (
        redeemedOffers.length === 0 ? (
          <div className="p9b-plate" style={{ maxWidth: 520 }} data-offers-section="redeemed-empty">
            <h3>Redeemed</h3>
            <p>{REDEEMED_EMPTY_NOTE}</p>
          </div>
        ) : (
          <div className="offers-tile-grid" data-offers-section="redeemed">
            {redeemedOffers.map((o) => (
              <OfferCard key={o.promotionId} offer={o} onOpen={() => setOpenId(o.promotionId)} />
            ))}
          </div>
        )
      )}

      {sheetOpen && openOffer && (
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

      {tab === 'cashback' && (
        <div className="p9b-plate" style={{ maxWidth: 520 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AppIcon name="card" size={22} style={{ color: '#10251E' }} />
            <h3>Instant UK cashback</h3>
          </div>
          {cashback.enabled && cashback.url ? (
            <>
              <p>Earn cashback when you shop with UK retailers. It is separate from your Scores.</p>
              <a href={cashback.url} target="_blank" rel="noopener noreferrer sponsored" className="p9b-btn primary" style={{ alignSelf: 'flex-start' }}>
                Open cashback
              </a>
            </>
          ) : (
            <p>{CASHBACK_SOON_NOTE} Keep earning Scores in the meantime.</p>
          )}
        </div>
      )}

      {tab === 'gift' && (
        <>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: '#3d4440' }}>UK e-gift cards for Amazon, Greggs, Costa, Sports Direct, Uber Eats and more. We email your card. 100 Scores = £1.</p>
          <div className="p9b-giftgrid">
            {giftCards.map((g) => (
              <div key={g.slug} className="p9b-gift">
                <h3>{`\u00A3${g.valueGbp} e-gift card`}</h3>
                <span className="p9b-cost">{formatScores(g.cost)} Scores</span>
                <RedeemButton kind="gift" rewardId={g.id} title={`\u00A3${g.valueGbp} e-gift card`} cost={g.cost} balance={balance} available={g.available} unavailableNote={GIFT_SOON_NOTE} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
