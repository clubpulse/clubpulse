// Rewards V1: three channels only, no cash out. Pure, so web, phone and tests share one set of numbers.
//   Offers (Awin)      unlock a tracked partner link for 20 to 50 Scores
//   Cashback           JamDoughnut, switched on with NEXT_PUBLIC_JAMDOUGHNUT_ENABLED and NEXT_PUBLIC_JAMDOUGHNUT_URL
//   Gift Cards         Tremendous: 2,500 = 5 pounds, 5,000 = 10, 12,500 = 25 (500 Scores = £1)
// Keep the numbers in step with supabase/migrations/20261227000003_rewards_v1_giftcard_500_per_gbp.sql (a test checks it).
import { AWIN_MERCHANTS } from '@/lib/awin';

export type OfferDef = { slug: string; merchantId: string; name: string; description: string; cost: number };

const COST_BY_MERCHANT: Record<string, number> = {
  '2435': 30,  // JD Sports
  '11491': 50, // Castore
  '6461': 40,  // Nike
  '6556': 30,  // Decathlon
  '15311': 50, // Gray-Nicolls
  '10498': 20, // Sainsburys
  '9498': 30,  // Myprotein
  '3776': 30,  // Currys
  '5575': 20,  // Amazon UK
  '14487': 30, // ASOS
  '3022': 20,  // eBay UK
};

const slugOf = (name: string) => `awin-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

/** The eleven UK Awin merchants, each with its unlock price. */
export const V1_OFFERS: OfferDef[] = AWIN_MERCHANTS.map((m) => ({
  slug: slugOf(m.name), merchantId: m.id, name: m.name, description: m.description, cost: COST_BY_MERCHANT[m.id],
}));

export type GiftTierDef = { slug: string; cost: number; valueGbp: number; title: string };

export const V1_GIFT_TIERS: GiftTierDef[] = [
  { slug: 'gift-5',  cost: 2500,  valueGbp: 5,  title: '5 pound e-gift card' },
  { slug: 'gift-10', cost: 5000,  valueGbp: 10, title: '10 pound e-gift card' },
  { slug: 'gift-25', cost: 12500, valueGbp: 25, title: '25 pound e-gift card' },
];

export const GIFT_BRANDS = 'Amazon, Greggs, Costa, Sports Direct, Uber Eats';

export type Cashback = { enabled: boolean; url: string | null };

/** JamDoughnut is on only when the flag is the word true and the link is a real https address. Anything else is "launching soon". */
export function jamDoughnutConfig(env: Record<string, string | undefined> = process.env): Cashback {
  const url = (env.NEXT_PUBLIC_JAMDOUGHNUT_URL ?? '').trim();
  if (env.NEXT_PUBLIC_JAMDOUGHNUT_ENABLED !== 'true') return { enabled: false, url: null };
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password ? { enabled: true, url: u.toString() } : { enabled: false, url: null };
  } catch {
    return { enabled: false, url: null };
  }
}

export const CLUB_ADMIN_NOTE = 'Club Admin accounts do not earn Scores. You can still spend any Scores you hold.';
export const GIFT_SOON_NOTE = 'Launching soon. Keep earning Scores.';
export const CASHBACK_SOON_NOTE = 'Instant UK cashback is launching soon.';
