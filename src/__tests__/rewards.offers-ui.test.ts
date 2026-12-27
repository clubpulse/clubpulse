/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { OfferCard } from '@/components/marketplace/OfferCard';
import { OfferUnlockSheet } from '@/components/marketplace/OfferUnlockSheet';
import { RewardsTabs } from '@/components/marketplace/RewardsTabs';
import type { MemberOfferView } from '@/lib/awin/promotions';
import type { RewardsCatalogue } from '@/lib/marketplace/service';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const read = (p: string) => readFileSync(p, 'utf8');

const locked: MemberOfferView = {
  promotionId: 2944742,
  kind: 'voucher',
  badge: 'Voucher code',
  advertiserId: 73265,
  advertiserName: 'Gains Nutrition',
  title: '25% Off All orders Over £60',
  description: '25% Off All orders Over £60',
  terms: 'Valid on orders over £60',
  endDate: '2030-12-31T18:15:00+00:00',
  hasVoucherCode: true,
  scoreCost: 20,
  unlocked: false,
  usageType: 'repeatable',
  maxUses: null,
  usageLabel: 'Unlimited uses',
};

const oneTimeLocked: MemberOfferView = {
  ...locked,
  promotionId: 11,
  title: '10% off your first order',
  description: '10% off your first order',
  terms: 'Valid on first order only',
  usageType: 'one_time',
  maxUses: 1,
  usageLabel: 'One-time offer',
};

const oneTimeUnlocked: MemberOfferView = {
  ...oneTimeLocked,
  unlocked: true,
  voucherCode: 'FIRST10',
  shopUrl: 'https://www.awin1.com/cread.php?clickref=shiftup_user-9_11',
};

const catalogue: RewardsCatalogue = {
  balance: 40,
  canEarn: true,
  offers: [],
  cashback: { enabled: false, url: null },
  giftCards: [],
  giftCardsLive: false,
};

const unlocked: MemberOfferView = {
  ...locked,
  unlocked: true,
  voucherCode: 'FIVEROFF',
  shopUrl: 'https://www.awin1.com/cread.php?clickref=shiftup_user-9_2944742',
};

describe('Offers tile grid and Unlock & Shop sheet', () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    host.remove();
  });

  it('renders a compact tile with headline, brand and Scores pill, and no voucher actions', () => {
    act(() => { root.render(createElement(OfferCard, { offer: locked, onOpen: () => undefined })); });
    expect(host.textContent).toContain('20 Scores');
    expect(host.textContent).toContain('25% OFF');
    expect(host.textContent).toContain('Gains Nutrition');
    expect(host.textContent).toContain('All orders Over £60');
    expect(host.textContent).toContain('Unlimited uses');
    expect(host.textContent).not.toContain('Copy code');
    expect(host.textContent).not.toContain('Shop at');
    expect(host.textContent).not.toContain('VOUCHER CODE');
    expect(host.textContent).not.toContain('Terms & conditions');
    expect(host.textContent).not.toContain('Valid on orders over £60');
    expect(host.querySelector('.offer-tile')?.getAttribute('data-unlocked')).toBe('false');
  });

  it('marks an unlocked tile with Unlocked and a Lime-ready border flag', () => {
    act(() => { root.render(createElement(OfferCard, { offer: unlocked, onOpen: () => undefined })); });
    expect(host.textContent).toContain('Unlocked');
    expect(host.textContent).toContain('Unlimited uses');
    expect(host.querySelector('.offer-tile')?.getAttribute('data-unlocked')).toBe('true');
    expect(host.querySelector('.offer-tile')?.getAttribute('data-redeemed')).toBe('false');
  });

  it('shows One-time offer on a locked single-use tile', () => {
    act(() => { root.render(createElement(OfferCard, { offer: oneTimeLocked, onOpen: () => undefined })); });
    expect(host.textContent).toContain('One-time offer');
    expect(host.textContent).toContain('20 Scores');
    expect(host.querySelector('.offer-tile')?.getAttribute('data-redeemed')).toBe('false');
  });

  it('marks an unlocked one-time tile as Redeemed', () => {
    act(() => { root.render(createElement(OfferCard, { offer: oneTimeUnlocked, onOpen: () => undefined })); });
    expect(host.textContent).toContain('Redeemed');
    expect(host.textContent).not.toContain('Unlocked');
    expect(host.querySelector('.offer-tile')?.getAttribute('data-redeemed')).toBe('true');
  });

  it('opens a locked sheet with one Unlock CTA', () => {
    act(() => {
      root.render(createElement(OfferUnlockSheet, {
        offer: locked, balance: 40, onClose: () => undefined, onUnlocked: () => undefined,
      }));
    });
    expect(host.textContent).toContain('Gains Nutrition');
    expect(host.textContent).toContain('25% OFF');
    expect(host.textContent).toContain('25% Off All orders Over £60');
    expect(host.textContent).toContain('Ends 31 Dec 2030');
    expect(host.textContent).toContain('Unlock for 20 Scores');
    expect(host.textContent).toContain('Unlimited uses');
    expect(host.textContent).toContain('Terms & conditions');
    expect(host.textContent).toContain('Valid on orders over £60');
    expect(host.textContent).not.toContain('Copy code');
  });

  it('shows the one-time rule on the locked sheet before unlock', () => {
    act(() => {
      root.render(createElement(OfferUnlockSheet, {
        offer: oneTimeLocked, balance: 40, onClose: () => undefined, onUnlocked: () => undefined,
      }));
    });
    expect(host.textContent).toContain('One-time offer');
    expect(host.textContent).toContain('Unlock for 20 Scores');
    expect(host.textContent).toContain('Terms & conditions');
    expect(host.textContent).toContain('Valid on first order only');
  });

  it('shows an inline shortfall on the locked sheet', () => {
    act(() => {
      root.render(createElement(OfferUnlockSheet, {
        offer: locked, balance: 5, onClose: () => undefined, onUnlocked: () => undefined,
      }));
    });
    expect(host.textContent).toContain('15 more Scores needed');
  });

  it('shows the selectable code, Copy code and Shop at Brand once unlocked', () => {
    act(() => {
      root.render(createElement(OfferUnlockSheet, {
        offer: unlocked, balance: 20, onClose: () => undefined, onUnlocked: () => undefined,
      }));
    });
    expect(host.textContent).toContain('FIVEROFF');
    expect(host.textContent).toContain('Copy code');
    expect(host.textContent).toContain('Shop at Gains Nutrition');
    expect(host.textContent).toContain('Terms & conditions');
    expect(host.textContent).toContain('Valid on orders over £60');
    expect(host.querySelector('a')?.getAttribute('href')).toContain('clickref=shiftup_user-9_2944742');
  });

  it('shows the standard fallback on the sheet when Awin left terms blank', () => {
    act(() => {
      root.render(createElement(OfferUnlockSheet, {
        offer: { ...locked, terms: null }, balance: 40, onClose: () => undefined, onUnlocked: () => undefined,
      }));
    });
    expect(host.textContent).toContain('Terms & conditions');
    expect(host.textContent).toContain('Standard retailer terms apply. Valid on eligible items at checkout; cannot be combined with other codes unless stated.');
  });

  it('keeps Terms & conditions on a redeemed one-time sheet', () => {
    act(() => {
      root.render(createElement(OfferUnlockSheet, {
        offer: oneTimeUnlocked, balance: 20, onClose: () => undefined, onUnlocked: () => undefined,
      }));
    });
    expect(host.textContent).toContain('Terms & conditions');
    expect(host.textContent).toContain('Valid on first order only');
    expect(host.textContent).toContain('Copy code');
  });
});

describe('Offers Active and Redeemed split', () => {
  let root: Root;
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
  });

  afterEach(() => {
    act(() => { root.unmount(); });
    host.remove();
  });

  function tab(label: string) {
    return [...host.querySelectorAll('[role="tab"]')].find((el) => el.textContent === label) as HTMLButtonElement;
  }

  it('shows four top tabs and keeps unlocked repeatable offers on Offers', () => {
    act(() => {
      root.render(createElement(RewardsTabs, {
        catalogue, offers: [locked, { ...unlocked, promotionId: 2944743 }], offersEmptyNote: null,
      }));
    });
    expect([...host.querySelectorAll('[role="tab"]')].map((el) => el.textContent)).toEqual(['Offers', 'Cashback', 'Gift Cards', 'Redeemed']);
    expect(host.querySelector('[data-offers-section="active"]')).not.toBeNull();
    expect(host.querySelector('[data-offers-section="redeemed"]')).toBeNull();
    expect(host.textContent).toContain('Unlocked');
    expect(host.textContent).not.toContain('No redeemed offers yet');
  });

  it('keeps Offers for active tiles and lists unlocked one-time offers on the Redeemed tab', () => {
    act(() => {
      root.render(createElement(RewardsTabs, {
        catalogue,
        offers: [oneTimeLocked, oneTimeUnlocked, unlocked],
        offersEmptyNote: null,
      }));
    });
    const active = host.querySelector('[data-offers-section="active"]');
    expect(active?.textContent).toContain('One-time offer');
    expect(active?.textContent).toContain('Unlimited uses');
    expect(active?.textContent).not.toContain('FIRST10');
    expect(host.querySelector('[data-offers-section="redeemed"]')).toBeNull();

    act(() => { tab('Redeemed').click(); });
    const redeemed = host.querySelector('[data-offers-section="redeemed"]');
    expect(redeemed?.querySelectorAll('.offer-tile')).toHaveLength(1);
    expect(redeemed?.textContent).toContain('Redeemed');
    expect(host.querySelector('[data-offers-section="active"]')).toBeNull();
  });

  it('shows a calm empty state on Redeemed when nothing is redeemed yet', () => {
    act(() => {
      root.render(createElement(RewardsTabs, {
        catalogue, offers: [locked], offersEmptyNote: null,
      }));
    });
    act(() => { tab('Redeemed').click(); });
    expect(host.textContent).toContain('No redeemed offers yet. One-time offers you unlock will appear here.');
    expect(host.querySelector('[data-offers-section="redeemed-empty"]')).not.toBeNull();
  });
});

describe('Offers UI source parity', () => {
  it('keeps the compact grid and sheet copy on web and phone', () => {
    const web = [
      'src/components/marketplace/RewardsTabs.tsx',
      'src/components/marketplace/OfferCard.tsx',
      'src/components/marketplace/OfferUnlockSheet.tsx',
      'src/lib/rewards/offerUsage.ts',
      'src/lib/rewards/offerTerms.ts',
    ].map(read).join('\n');
    const phone = [
      'expo/app/(tabs)/marketplace.tsx',
      'expo/components/OfferCard.tsx',
      'expo/components/OfferUnlockSheet.tsx',
      'src/lib/rewards/offerUsage.ts',
      'src/lib/rewards/offerTerms.ts',
    ].map(read).join('\n');
    for (const n of ['Unlock for', 'Copy code', 'Copied', 'Shop at', 'Unlocked', 'more Scores needed', 'Redeemed', 'Unlimited uses', 'One-time offer', 'Up to', 'Terms & conditions', 'Standard retailer terms apply. Valid on eligible items at checkout; cannot be combined with other codes unless stated.']) {
      expect(web).toContain(n);
      expect(phone).toContain(n);
    }
    expect(web).toContain('offers-tile-grid');
    expect(phone).toContain('offerGrid');
    expect(web).toContain("'Redeemed'");
    expect(phone).toContain("'Redeemed'");
    expect(read('src/lib/rewards/v1.ts')).toContain('No redeemed offers yet. One-time offers you unlock will appear here.');
    expect(read('expo/lib/rewardsV1.ts')).toContain('No redeemed offers yet. One-time offers you unlock will appear here.');
    expect(read('src/components/layout/app-v6.css')).toContain('rewards-tabs');
    expect(web).not.toContain('VOUCHER CODE');
    expect(phone).not.toContain('VOUCHER CODE');
    expect(read('src/components/layout/app-v6.css')).toContain('repeat(2, minmax(0, 1fr))');
    expect(read('src/components/layout/app-v6.css')).toContain('repeat(3, minmax(0, 1fr))');
    expect(read('src/components/layout/app-v6.css')).toContain('offer-sheet-actions { flex-direction: column; }');
  });
});
