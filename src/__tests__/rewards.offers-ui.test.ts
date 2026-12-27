/**
 * @jest-environment jsdom
 */
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { OfferCard } from '@/components/marketplace/OfferCard';
import { OfferUnlockSheet } from '@/components/marketplace/OfferUnlockSheet';
import type { MemberOfferView } from '@/lib/awin/promotions';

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
    expect(host.textContent).not.toContain('Copy code');
    expect(host.textContent).not.toContain('Shop at');
    expect(host.textContent).not.toContain('VOUCHER CODE');
    expect(host.querySelector('.offer-tile')?.getAttribute('data-unlocked')).toBe('false');
  });

  it('marks an unlocked tile with Unlocked and a Lime-ready border flag', () => {
    act(() => { root.render(createElement(OfferCard, { offer: unlocked, onOpen: () => undefined })); });
    expect(host.textContent).toContain('Unlocked');
    expect(host.querySelector('.offer-tile')?.getAttribute('data-unlocked')).toBe('true');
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
    expect(host.textContent).not.toContain('Copy code');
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
    expect(host.querySelector('a')?.getAttribute('href')).toContain('clickref=shiftup_user-9_2944742');
  });
});

describe('Offers UI source parity', () => {
  it('keeps the compact grid and sheet copy on web and phone', () => {
    const web = [
      'src/components/marketplace/RewardsTabs.tsx',
      'src/components/marketplace/OfferCard.tsx',
      'src/components/marketplace/OfferUnlockSheet.tsx',
    ].map(read).join('\n');
    const phone = [
      'expo/app/(tabs)/marketplace.tsx',
      'expo/components/OfferCard.tsx',
      'expo/components/OfferUnlockSheet.tsx',
    ].map(read).join('\n');
    for (const n of ['Unlock for', 'Copy code', 'Copied', 'Shop at', 'Unlocked', 'more Scores needed']) {
      expect(web).toContain(n);
      expect(phone).toContain(n);
    }
    expect(web).toContain('offers-tile-grid');
    expect(phone).toContain('offerGrid');
    expect(web).not.toContain('VOUCHER CODE');
    expect(phone).not.toContain('VOUCHER CODE');
    expect(read('src/components/layout/app-v6.css')).toContain('repeat(2, minmax(0, 1fr))');
    expect(read('src/components/layout/app-v6.css')).toContain('repeat(3, minmax(0, 1fr))');
    expect(read('src/components/layout/app-v6.css')).toContain('offer-sheet-actions { flex-direction: column; }');
  });
});
