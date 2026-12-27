// The phone's side of Rewards V1 (Offers, Cashback, Gift Cards). Keep in step with src/lib/rewards/v1.ts and the
// catalogue returned by GET /api/rewards/catalogue. Free of React Native imports so it can be tested on its own.

export type OfferView = { id: string | null; slug: string; name: string; description: string; cost: number; available: boolean };
export type GiftCardView = { id: string | null; slug: string; title: string; cost: number; valueGbp: number; brands: string; available: boolean };
export type Catalogue = {
  balance: number;
  canEarn: boolean;
  offers: OfferView[];
  cashback: { enabled: boolean; url: string | null };
  giftCards: GiftCardView[];
  giftCardsLive: boolean;
};

export type RewardsTab = 'offers' | 'cashback' | 'gift';
export const REWARDS_TABS: Array<{ key: RewardsTab; label: string }> = [
  { key: 'offers', label: 'Offers' },
  { key: 'cashback', label: 'Cashback' },
  { key: 'gift', label: 'Gift Cards' },
];

export const CLUB_ADMIN_NOTE = 'Club Admin accounts do not earn Scores. You can still spend any Scores you hold.';
export const GIFT_SOON_NOTE = 'Launching soon. Keep earning Scores.';
export const CASHBACK_SOON_NOTE = 'Instant UK cashback is launching soon.';

export const giftTitle = (valueGbp: number) => `\u00A3${valueGbp} e-gift card`;

/** One key for each confirm, so a double tap spends once. */
export function newIdempotencyKey(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
