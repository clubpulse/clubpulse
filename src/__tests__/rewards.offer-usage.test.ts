/** @jest-environment node */
import { readFileSync } from 'node:fs';
import {
  classifyOfferUsage,
  isRedeemedOneTimeOffer,
  splitMemberOffers,
  usageForOffer,
} from '@/lib/rewards/offerUsage';
import { parseLivePromotions, toMemberOffer } from '@/lib/awin/promotions';

const read = (p: string) => readFileSync(p, 'utf8');

const GAINS = [
  { title: '£5 OFF Orders over £60', description: '£5 OFF Orders over £60', terms: '£5 OFF Orders over £60', code: 'FIVEROFF' },
  { title: '10% off Creatine Monohydrate 1KG', description: '10% off Creatine Monohydrate 1KG', terms: '10% off Creatine Monohydrate 1KG', code: 'GAINS10' },
  { title: '20% Off everything', description: '20% Off everything', terms: '20% Off everything', code: 'GAINS20' },
  { title: '25% Off All orders Over £60', description: '25% Off All orders Over £60', terms: '25% Off All orders Over £60', code: 'GAINS25' },
];

describe('classifyOfferUsage', () => {
  it.each([
    ['10% off your first order', 'first order'],
    ['Save £10 on your 1st order', '1st order'],
    ['Welcome gift for new customer', 'new customer'],
    ['New customers only', 'new customers'],
    ['Single use voucher', 'single use'],
    ['This is a single-use code', 'single-use'],
    ['One time welcome offer', 'one time'],
    ['One-time member code', 'one-time'],
    ['Once per customer', 'once per customer'],
    ['One per customer', 'one per customer'],
    ['1 use per account', '1 use per'],
    ['Limit 1 per household', 'limit 1'],
    ['One use only', 'one use only'],
  ])('marks %s as a one-time offer (%s)', (text) => {
    expect(classifyOfferUsage({ title: text, description: text, terms: text })).toEqual({
      usageType: 'one_time', maxUses: 1, usageLabel: 'One-time offer',
    });
  });

  it.each([
    ['Up to 3 uses', 3],
    ['Valid for 2 orders', 2],
    ['Max 5 uses', 5],
    ['Can be used 3 times', 3],
    ['Limit 4 per customer', 4],
  ])('reads an explicit cap from %s', (text, n) => {
    expect(classifyOfferUsage({ title: 'Member deal', description: text, terms: text })).toEqual({
      usageType: 'repeatable', maxUses: n, usageLabel: `Up to ${n} uses`,
    });
  });

  it('treats Gains Nutrition open offers as unlimited, without inventing a cap', () => {
    for (const offer of GAINS) {
      expect(classifyOfferUsage(offer)).toEqual({
        usageType: 'repeatable', maxUses: null, usageLabel: 'Unlimited uses',
      });
    }
  });

  it('does not treat a spend threshold or pack size as a usage cap', () => {
    expect(classifyOfferUsage({ title: '25% Off All orders Over £60' }).maxUses).toBeNull();
    expect(classifyOfferUsage({ title: '10% off Creatine Monohydrate 1KG' }).usageType).toBe('repeatable');
  });

  it('lets a one-time phrase win over a later numeric cap', () => {
    expect(classifyOfferUsage({
      title: 'New customers only',
      terms: 'Up to 3 uses',
    }).usageType).toBe('one_time');
  });
});

describe('usageForOffer and splitMemberOffers', () => {
  const lockedOneTime = {
    promotionId: 1, unlocked: false, title: '10% off your first order', description: '', terms: '',
  };
  const unlockedOneTime = { ...lockedOneTime, unlocked: true };
  const unlockedRepeatable = {
    promotionId: 2, unlocked: true, title: '25% Off All orders Over £60', description: '', terms: '',
    usageType: 'repeatable' as const, maxUses: null, usageLabel: 'Unlimited uses',
  };
  const lockedRepeatable = { ...unlockedRepeatable, promotionId: 3, unlocked: false };

  it('falls back to the live text when the API fields are missing', () => {
    expect(usageForOffer({ title: 'Once per customer' })).toEqual({
      usageType: 'one_time', maxUses: 1, usageLabel: 'One-time offer',
    });
  });

  it('moves unlocked one-time offers to Redeemed and keeps unlocked repeatable offers Active', () => {
    const split = splitMemberOffers([lockedOneTime, unlockedOneTime, unlockedRepeatable, lockedRepeatable]);
    expect(split.active.map((o) => o.promotionId)).toEqual([1, 2, 3]);
    expect(split.redeemed.map((o) => o.promotionId)).toEqual([1]);
    expect(isRedeemedOneTimeOffer(unlockedOneTime)).toBe(true);
    expect(isRedeemedOneTimeOffer(unlockedRepeatable)).toBe(false);
    expect(isRedeemedOneTimeOffer(lockedOneTime)).toBe(false);
  });
});

describe('offers API view includes usage fields', () => {
  it('classifies a live Gains Nutrition voucher as unlimited', () => {
    const promo = parseLivePromotions({
      data: [{
        promotionId: 2944742,
        type: 'voucher',
        advertiser: { id: 73265, name: 'Gains Nutrition', joined: true },
        title: '25% Off All orders Over £60',
        description: '25% Off All orders Over £60',
        terms: '25% Off All orders Over £60',
        status: 'active',
        urlTracking: 'https://www.awin1.com/cread.php?awinmid=73265&awinaffid=3107853&ued=https%3A%2F%2Fgainsnutrition.uk%2F',
        voucher: { code: 'GAINS25' },
      }],
    })[0];
    const view = toMemberOffer(promo, 'user-9', null);
    expect(view).toMatchObject({
      usageType: 'repeatable', maxUses: null, usageLabel: 'Unlimited uses', unlocked: false,
    });
    expect(view).not.toHaveProperty('voucherCode');
  });

  it('is the same helper the phone imports', () => {
    expect(read('expo/components/OfferCard.tsx')).toContain("from '../../src/lib/rewards/offerUsage'");
    expect(read('expo/components/OfferUnlockSheet.tsx')).toContain("from '../../src/lib/rewards/offerUsage'");
    expect(read('expo/app/(tabs)/marketplace.tsx')).toContain("from '../../../src/lib/rewards/offerUsage'");
    expect(read('src/components/marketplace/OfferCard.tsx')).toContain("from '@/lib/rewards/offerUsage'");
    expect(read('src/lib/awin/promotions.ts')).toContain("from '@/lib/rewards/offerUsage'");
  });
});
