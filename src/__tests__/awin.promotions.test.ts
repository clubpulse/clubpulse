/** @jest-environment node */
import { readFileSync } from 'node:fs';
import {
  OFFERS_EMPTY_NOTE,
  parseLivePromotions,
  toMemberOffer,
  withClickref,
} from '@/lib/awin/promotions';

const SAMPLE = {
  data: [
    {
      promotionId: 2944742,
      type: 'voucher',
      advertiser: { id: 73265, name: 'Gains Nutrition', joined: true },
      title: '25% Off All orders Over £60',
      description: '25% Off All orders Over £60',
      terms: '25% Off All orders Over £60',
      startDate: '2024-11-24T18:17:00+00:00',
      endDate: '2030-12-31T18:15:00+00:00',
      status: 'active',
      url: 'https://gainsnutrition.uk/',
      urlTracking: 'https://www.awin1.com/cread.php?awinmid=73265&awinaffid=3107853&ued=https%3A%2F%2Fgainsnutrition.uk%2F',
      voucher: { code: 'GAINS25', exclusive: false, attributable: false },
    },
    {
      promotionId: 11,
      type: 'deal',
      advertiser: { id: 73265, name: 'Gains Nutrition', joined: true },
      title: 'Sale on whey',
      description: 'Sale on whey',
      terms: 'While stocks last',
      status: 'active',
      urlTracking: 'https://www.awin1.com/cread.php?awinmid=73265&awinaffid=3107853&ued=https%3A%2F%2Fgainsnutrition.uk%2Fsale',
    },
    {
      promotionId: 12,
      type: 'voucher',
      advertiser: { id: 1, name: 'Pending Brand', joined: false },
      title: 'Should hide',
      status: 'active',
      urlTracking: 'https://www.awin1.com/cread.php?awinmid=1&awinaffid=3107853',
      voucher: { code: 'NOPE' },
    },
  ],
  pagination: { page: 1, pageSize: 100, total: 3 },
};

describe('Awin promotions parsing', () => {
  it('keeps joined active vouchers and deals, and drops unjoined brands', () => {
    const list = parseLivePromotions(SAMPLE, new Date('2026-12-27T00:00:00Z'));
    expect(list.map((p) => p.promotionId)).toEqual([2944742, 11]);
    expect(list[0]).toMatchObject({ kind: 'voucher', voucherCode: 'GAINS25', advertiserName: 'Gains Nutrition', terms: '25% Off All orders Over £60' });
    expect(list[1]).toMatchObject({ kind: 'deal', voucherCode: null, title: 'Sale on whey', terms: 'While stocks last' });
  });

  it('reads a bare array as well as a wrapped payload', () => {
    expect(parseLivePromotions(SAMPLE.data).length).toBe(2);
  });
});

describe('clickref URL building', () => {
  it('appends clickref with the URL API and keeps existing query params', () => {
    const url = withClickref(SAMPLE.data[0].urlTracking, 'user-9', 2944742);
    const parsed = new URL(url);
    expect(parsed.searchParams.get('awinmid')).toBe('73265');
    expect(parsed.searchParams.get('awinaffid')).toBe('3107853');
    expect(parsed.searchParams.get('clickref')).toBe('shiftup_user-9_2944742');
    expect(parsed.searchParams.get('ued')).toBe('https://gainsnutrition.uk/');
  });
});

describe('voucher codes stay hidden until unlock', () => {
  const promo = parseLivePromotions(SAMPLE)[0];
  it('the pre-unlock card has hasVoucherCode and no code or shop URL', () => {
    const view = toMemberOffer(promo, 'user-9', null);
    expect(view.hasVoucherCode).toBe(true);
    expect(view.unlocked).toBe(false);
    expect(view.usageType).toBe('repeatable');
    expect(view.maxUses).toBeNull();
    expect(view.usageLabel).toBe('Unlimited uses');
    expect(view).not.toHaveProperty('voucherCode');
    expect(view).not.toHaveProperty('shopUrl');
    expect(JSON.stringify(view)).not.toContain('GAINS25');
  });
  it('after unlock the same member sees the real code and tracked URL', () => {
    const view = toMemberOffer(promo, 'user-9', { voucherCode: 'GAINS25', shopUrl: withClickref(promo.urlTracking, 'user-9', promo.promotionId) });
    expect(view.unlocked).toBe(true);
    expect(view.voucherCode).toBe('GAINS25');
    expect(view.shopUrl).toContain('clickref=shiftup_user-9_2944742');
  });
});

describe('empty state and hidden static brands', () => {
  it('uses the calm empty note', () => {
    expect(OFFERS_EMPTY_NOTE).toBe('New partner offers are being approved — check back soon');
    expect(parseLivePromotions({ data: [] })).toEqual([]);
  });
  it('the Offers tab no longer lists the eleven seeded merchants', () => {
    const web = readFileSync('src/components/marketplace/RewardsTabs.tsx', 'utf8');
    const phone = readFileSync('expo/app/(tabs)/marketplace.tsx', 'utf8');
    const catalogue = readFileSync('src/lib/marketplace/service.ts', 'utf8');
    for (const src of [web, phone, catalogue]) {
      expect(src).not.toContain('JD Sports');
      expect(src).not.toContain('awin-jd-sports');
    }
    expect(web).toContain('OFFERS_EMPTY_NOTE');
    expect(phone).toContain('OFFERS_EMPTY_NOTE');
    expect(readFileSync('src/lib/rewards/v1.ts', 'utf8')).toContain(OFFERS_EMPTY_NOTE);
    expect(catalogue).toContain('offers: []');
  });
});
