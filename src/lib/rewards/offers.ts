import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { fetchLiveAwinPromotions, awinPromotionsConfigured } from '@/lib/awin/promotions-fetch';
import {
  OFFERS_EMPTY_NOTE,
  findLivePromotion,
  toMemberOffer,
  withClickref,
  type LiveAwinPromotion,
  type MemberOfferView,
} from '@/lib/awin/promotions';

export type MemberOffersPayload = {
  offers: MemberOfferView[];
  emptyNote: string | null;
};

type RedemptionRow = {
  awin_promotion_id?: number | null;
  voucher_token?: string | null;
  fulfilment_data?: Record<string, unknown> | null;
  status?: string | null;
};

function promotionIdOf(row: RedemptionRow): number | null {
  if (typeof row.awin_promotion_id === 'number' && row.awin_promotion_id > 0) return row.awin_promotion_id;
  const raw = row.fulfilment_data?.awin_promotion_id;
  if (typeof raw === 'number' && raw > 0) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw)) return Number(raw);
  return null;
}

function unlockedFrom(row: RedemptionRow, promo: LiveAwinPromotion, userId: string): { voucherCode: string | null; shopUrl: string | null } {
  const data = row.fulfilment_data ?? {};
  const savedCode = (typeof row.voucher_token === 'string' && row.voucher_token) || (typeof data.voucher_code === 'string' ? data.voucher_code : null);
  const savedUrl = typeof data.shop_url === 'string' ? data.shop_url : null;
  return {
    voucherCode: savedCode || promo.voucherCode,
    shopUrl: savedUrl || withClickref(promo.urlTracking, userId, promo.promotionId),
  };
}

async function unlockedByPromotion(userId: string): Promise<Map<number, RedemptionRow>> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('reward_redemptions')
    .select('voucher_token, fulfilment_data, status')
    .eq('user_id', userId)
    .in('status', ['pending', 'fulfilled']);
  const map = new Map<number, RedemptionRow>();
  for (const row of (data ?? []) as RedemptionRow[]) {
    const id = promotionIdOf(row);
    if (id) map.set(id, row);
  }
  return map;
}

/** Live joined offers for this member. Codes and tracked URLs appear only after unlock. */
export async function listMemberOffers(userId: string): Promise<MemberOffersPayload> {
  if (!awinPromotionsConfigured()) return { offers: [], emptyNote: OFFERS_EMPTY_NOTE };
  let live: LiveAwinPromotion[] = [];
  try {
    live = await fetchLiveAwinPromotions();
  } catch {
    live = [];
  }
  if (live.length === 0) return { offers: [], emptyNote: OFFERS_EMPTY_NOTE };

  let unlocked = new Map<number, RedemptionRow>();
  try {
    unlocked = await unlockedByPromotion(userId);
  } catch {
    unlocked = new Map();
  }

  return {
    offers: live.map((promo) => {
      const row = unlocked.get(promo.promotionId);
      return toMemberOffer(promo, userId, row ? unlockedFrom(row, promo, userId) : null);
    }),
    emptyNote: null,
  };
}

export async function livePromotionForUnlock(promotionId: number): Promise<LiveAwinPromotion | null> {
  if (!awinPromotionsConfigured()) return null;
  const live = await fetchLiveAwinPromotions();
  return findLivePromotion(live, promotionId) ?? null;
}
