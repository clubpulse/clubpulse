// The phone's side of Rewards V1 (Offers, Cashback, Gift Cards, Redeemed). Keep in step with src/lib/rewards/v1.ts and the
// catalogue returned by GET /api/rewards/catalogue plus live offers from GET /api/rewards/offers.

export type OfferView = { id: string | null; slug: string; name: string; description: string; cost: number; available: boolean };
export type GiftCardView = { id: string | null; slug: string; title: string; cost: number; valueGbp: number; brands: string; available: boolean };
export type MemberOfferView = {
  promotionId: number;
  kind: 'voucher' | 'deal';
  badge: 'Voucher code' | 'Partner deal';
  advertiserId: number;
  advertiserName: string;
  title: string;
  description: string;
  terms: string | null;
  endDate: string | null;
  hasVoucherCode: boolean;
  scoreCost: number;
  unlocked: boolean;
  usageType?: 'one_time' | 'repeatable';
  maxUses?: number | null;
  usageLabel?: string;
  voucherCode?: string;
  shopUrl?: string;
};
export type Catalogue = {
  balance: number;
  canEarn: boolean;
  offers: OfferView[];
  cashback: { enabled: boolean; url: string | null };
  giftCards: GiftCardView[];
  giftCardsLive: boolean;
};
export type OffersPayload = { offers: MemberOfferView[]; emptyNote: string | null };

export type RewardsTab = 'offers' | 'cashback' | 'gift' | 'redeemed';
export const REWARDS_TABS: Array<{ key: RewardsTab; label: string }> = [
  { key: 'offers', label: 'Offers' },
  { key: 'cashback', label: 'Cashback' },
  { key: 'gift', label: 'Gift Cards' },
  { key: 'redeemed', label: 'Redeemed' },
];

export const OFFER_UNLOCK_COST = 20;
export const OFFERS_EMPTY_NOTE = 'New partner offers are being approved — check back soon';
export const OFFERS_ACTIVE_EMPTY_NOTE = 'No active offers right now.';
export const REDEEMED_EMPTY_NOTE = 'No redeemed offers yet. One-time offers you unlock will appear here.';
export const CLUB_ADMIN_NOTE = 'Club Admin accounts do not earn Scores. You can still spend any Scores you hold.';
export const GIFT_SOON_NOTE = 'Launching soon. Keep earning Scores.';
export const CASHBACK_SOON_NOTE = 'Instant UK cashback is launching soon.';

export const giftTitle = (valueGbp: number) => `\u00A3${valueGbp} e-gift card`;

/** One key for each confirm, so a double tap spends once. */
export function newIdempotencyKey(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}
