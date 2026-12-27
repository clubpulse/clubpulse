/** @jest-environment node */
import { readFileSync } from 'node:fs';
import { parseLivePromotions, toMemberOffer } from '@/lib/awin/promotions';
import { cleanOfferTerms, OFFER_TERMS_FALLBACK, offerTermsDisplay } from '@/lib/rewards/offerTerms';

const read = (p: string) => readFileSync(p, 'utf8');

const LIVE = {
  promotionId: 2944742,
  type: 'voucher',
  advertiser: { id: 73265, name: 'Gains Nutrition', joined: true },
  title: '25% Off All orders Over £60',
  description: '25% Off All orders Over £60',
  terms: '25% Off All orders Over £60',
  status: 'active',
  urlTracking: 'https://www.awin1.com/cread.php?awinmid=73265&awinaffid=3107853&ued=https%3A%2F%2Fgainsnutrition.uk%2F',
  voucher: { code: 'GAINS25' },
  endDate: '2030-12-31T18:15:00+00:00',
};

describe('cleanOfferTerms', () => {
  it('trims advertiser terms and leaves the wording intact', () => {
    expect(cleanOfferTerms('  Valid on orders over £60.  ')).toBe('Valid on orders over £60.');
  });

  it('returns null when Awin leaves terms blank', () => {
    expect(cleanOfferTerms('')).toBeNull();
    expect(cleanOfferTerms('   ')).toBeNull();
    expect(cleanOfferTerms(null)).toBeNull();
    expect(cleanOfferTerms(undefined)).toBeNull();
  });

  it('strips raw HTML and keeps the readable terms text', () => {
    expect(cleanOfferTerms('<p>One use per customer.</p><p>Cannot be combined with other codes.</p>')).toBe(
      'One use per customer.\nCannot be combined with other codes.',
    );
    expect(cleanOfferTerms('Valid on orders &amp; eligible items.<br>UK only.')).toBe(
      'Valid on orders & eligible items.\nUK only.',
    );
  });

  it('does not treat a spend threshold as HTML', () => {
    expect(cleanOfferTerms('Valid on orders < £60')).toBe('Valid on orders < £60');
  });
});

describe('offerTermsDisplay', () => {
  it('shows the advertiser terms when Awin returned them', () => {
    expect(offerTermsDisplay('While stocks last')).toBe('While stocks last');
  });

  it('shows the standard fallback when terms are missing', () => {
    expect(offerTermsDisplay(null)).toBe(OFFER_TERMS_FALLBACK);
    expect(offerTermsDisplay('')).toBe(OFFER_TERMS_FALLBACK);
    expect(OFFER_TERMS_FALLBACK).toBe(
      'Standard retailer terms apply. Valid on eligible items at checkout; cannot be combined with other codes unless stated.',
    );
  });
});

describe('offers API exposes live terms', () => {
  it('passes cleaned Awin terms through to the member view', () => {
    const promo = parseLivePromotions({ data: [{ ...LIVE, terms: '<p>Valid on orders over £60</p>' }] })[0];
    expect(promo.terms).toBe('Valid on orders over £60');
    const view = toMemberOffer(promo, 'user-9', null);
    expect(view.terms).toBe('Valid on orders over £60');
    expect(view.endDate).toBe('2030-12-31T18:15:00+00:00');
    expect(view.usageLabel).toBe('Unlimited uses');
  });

  it('returns null terms when the advertiser left the field blank, without copying the title', () => {
    const promo = parseLivePromotions({ data: [{ ...LIVE, terms: '' }] })[0];
    expect(promo.terms).toBeNull();
    expect(toMemberOffer(promo, 'user-9', null).terms).toBeNull();
    const missing = parseLivePromotions({ data: [{ ...LIVE, terms: undefined }] })[0];
    expect(missing.terms).toBeNull();
  });

  it('is the same helper the phone imports', () => {
    expect(read('expo/components/OfferUnlockSheet.tsx')).toContain("from '../../src/lib/rewards/offerTerms'");
    expect(read('src/components/marketplace/OfferUnlockSheet.tsx')).toContain("from '@/lib/rewards/offerTerms'");
    expect(read('src/lib/awin/promotions.ts')).toContain("from '@/lib/rewards/offerTerms'");
  });
});
