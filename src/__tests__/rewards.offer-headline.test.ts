/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { extractOfferHeadline, formatOfferExpiry } from '@/lib/rewards/offerHeadline';

const read = (p: string) => readFileSync(p, 'utf8');

describe('extractOfferHeadline', () => {
  it('pulls the spec examples from live-style titles', () => {
    expect(extractOfferHeadline({ title: '£5 OFF Orders over £60', kind: 'voucher' })).toEqual({
      headline: '£5 OFF', subtitle: 'Orders over £60',
    });
    expect(extractOfferHeadline({ title: '10% off Creatine Monohydrate 1KG', kind: 'voucher' })).toEqual({
      headline: '10% OFF', subtitle: 'Creatine Monohydrate 1KG',
    });
    expect(extractOfferHeadline({ title: '20% Off everything', kind: 'voucher' }).headline).toBe('20% OFF');
    expect(extractOfferHeadline({ title: '25% Off All orders Over £60', kind: 'voucher' })).toEqual({
      headline: '25% OFF', subtitle: 'All orders Over £60',
    });
    expect(extractOfferHeadline({ title: 'Up to 21% off sitewide', kind: 'deal' })).toEqual({
      headline: 'UP TO 21%', subtitle: 'sitewide',
    });
  });

  it('does not treat a spend threshold as the discount', () => {
    expect(extractOfferHeadline({ title: 'Free delivery on orders over £60', kind: 'deal' })).toEqual({
      headline: 'DEAL', subtitle: 'Free delivery on orders over £60',
    });
  });

  it('reads the description when the title has no amount', () => {
    expect(extractOfferHeadline({
      title: 'Member exclusive',
      description: 'Save £10 on your first order',
      kind: 'voucher',
    })).toEqual({ headline: '£10 OFF', subtitle: 'Member exclusive' });
  });

  it('falls back to OFFER or DEAL when no amount or percent is present', () => {
    expect(extractOfferHeadline({ title: 'Sale on whey', kind: 'deal' })).toEqual({
      headline: 'DEAL', subtitle: 'Sale on whey',
    });
    expect(extractOfferHeadline({ title: 'Welcome gift', kind: 'voucher' })).toEqual({
      headline: 'OFFER', subtitle: 'Welcome gift',
    });
  });

  it('formats a short expiry line', () => {
    expect(formatOfferExpiry('2030-12-31T18:15:00+00:00')).toBe('Ends 31 Dec 2030');
    expect(formatOfferExpiry(null)).toBeNull();
    expect(formatOfferExpiry('not-a-date')).toBeNull();
  });

  it('is the same helper the phone imports', () => {
    expect(read('expo/components/OfferCard.tsx')).toContain("from '../../src/lib/rewards/offerHeadline'");
    expect(read('expo/components/OfferUnlockSheet.tsx')).toContain("from '../../src/lib/rewards/offerHeadline'");
    expect(read('src/components/marketplace/OfferCard.tsx')).toContain("from '@/lib/rewards/offerHeadline'");
    expect(read('src/components/marketplace/OfferUnlockSheet.tsx')).toContain("from '@/lib/rewards/offerHeadline'");
  });
});
