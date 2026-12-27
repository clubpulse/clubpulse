import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ActionResult } from '@/lib/types/action';
import type { RedemptionResult, Reward } from '@/lib/types/reward';

import { isUuid } from '@/lib/utils/validate';
import { isClubAdminOnly } from '@/lib/scores/eligibility';
import { isTremendousConfigured } from '@/lib/tremendous/client';
import { GIFT_BRANDS, V1_GIFT_TIERS, V1_OFFERS, jamDoughnutConfig, type Cashback } from '@/lib/rewards/v1';

export async function listActiveRewards(supabase: SupabaseClient, category?: string): Promise<ActionResult<Reward[]>> {
  let query = supabase
    .from('rewards_catalogue')
    .select('*')
    .eq('is_active', true)
    .order('creds_cost', { ascending: true });

  if (category) query = query.eq('category', category);

  const { data, error } = await query;

  if (error) return { success: false, error: error.message };
  return { success: true, data: (data ?? []) as Reward[] };
}

export async function fetchReward(
  supabase: SupabaseClient,
  rewardId: string
): Promise<ActionResult<Reward>> {
  if (!isUuid(rewardId)) return { success: false, error: 'Reward not found' };

  const { data, error } = await supabase
    .from('rewards_catalogue')
    .select('*')
    .eq('id', rewardId)
    .eq('is_active', true)
    .maybeSingle();

  if (error) return { success: false, error: error.message };
  if (!data) return { success: false, error: 'Reward not found' };
  return { success: true, data: data as Reward };
}

type RedeemRpcResult =
  | { ok: true; redemption_id: string; creds_spent: number; balance: number }
  | { ok: false; error: 'not_found' | 'out_of_stock'; }
  | { ok: false; error: 'insufficient_creds'; balance: number; cost: number };

// userId must already be verified by the caller. Deduction, stock and the redemption row are
// handled atomically by the redeem_reward SQL function (service role only).
export async function redeemRewardForUser(
  userId: string,
  rewardId: string
): Promise<ActionResult<RedemptionResult>> {
  if (!isUuid(rewardId)) return { success: false, error: 'Reward not found' };

  const admin = createAdminClient();

  // Merchandise needs a size and a delivery address, so it has its own route (redeem-merch).
  // If the column is not there yet the lookup fails and the reward is treated as an ordinary one.
  const { data: kind } = await admin.from('rewards_catalogue').select('is_merch, channel').eq('id', rewardId).maybeSingle();
  if (kind?.is_merch) return { success: false, error: 'This item needs a size and a delivery address.' };
  // Offers and gift cards have their own routes (they also hand over a link or order a card)
  if (kind?.channel === 'awin' || kind?.channel === 'tremendous') return { success: false, error: 'Use the Offers or Gift Cards tab to redeem this.' };

  const { data, error } = await admin.rpc('redeem_reward', {
    p_user_id:   userId,
    p_reward_id: rewardId,
  });
  if (error) return { success: false, error: 'Could not complete redemption' };

  const result = data as RedeemRpcResult;
  if (!result.ok) {
    switch (result.error) {
      case 'not_found':
        return { success: false, error: 'Reward not found' };
      case 'out_of_stock':
        return { success: false, error: 'This reward is out of stock' };
      case 'insufficient_creds':
        return { success: false, error: `Not enough Scores. Need ${result.cost}, have ${result.balance}.` };
    }
  }

  return {
    success: true,
    data: {
      redemptionId: result.redemption_id,
      scoresSpent:   result.creds_spent,
      balance:      result.balance,
    },
  };
}

// ── Rewards V1: three channels (Offers, Cashback, Gift Cards) ────────────────

export type OfferView = { id: string | null; slug: string; name: string; description: string; cost: number; available: boolean };
export type GiftCardView = { id: string | null; slug: string; title: string; cost: number; valueGbp: number; brands: string; available: boolean };
export type RewardsCatalogue = {
  balance: number;
  /** False for a Club Admin-only account: it does not earn Scores. */
  canEarn: boolean;
  offers: OfferView[];
  cashback: Cashback;
  giftCards: GiftCardView[];
  /** True once Tremendous is set up on the server. The tiers always show; they are only disabled until then. */
  giftCardsLive: boolean;
};

type CatalogueRow = { id: string; slug: string | null; creds_cost: number; stock_count: number | null };

/**
 * One catalogue for web and phone. Always returns all eleven offers and all three gift card tiers, so nothing looks
 * broken before the migration or the Tremendous key arrive: a tier with no database row, or no key, is simply not available.
 */
export async function getRewardsCatalogue(userId: string): Promise<RewardsCatalogue> {
  const admin = createAdminClient();
  const [{ data: rows }, { data: wallet }, clubAdminOnly] = await Promise.all([
    admin.from('rewards_catalogue').select('id, slug, creds_cost, stock_count').in('channel', ['awin', 'tremendous']).eq('is_active', true),
    admin.from('creds_wallet').select('flexi_balance, reward_balance').eq('user_id', userId).maybeSingle(),
    isClubAdminOnly(admin, userId).catch(() => false),
  ]);
  const bySlug = new Map(((rows ?? []) as CatalogueRow[]).filter((r) => r.slug).map((r) => [r.slug as string, r]));
  const live = isTremendousConfigured();
  const inStock = (r: CatalogueRow | undefined) => !!r && (r.stock_count === null || r.stock_count > 0);

  return {
    balance: Number(wallet?.flexi_balance ?? 0) + Number(wallet?.reward_balance ?? 0),
    canEarn: !clubAdminOnly,
    offers: V1_OFFERS.map((o) => {
      const row = bySlug.get(o.slug);
      return { id: row?.id ?? null, slug: o.slug, name: o.name, description: o.description, cost: row?.creds_cost ?? o.cost, available: inStock(row) };
    }),
    cashback: jamDoughnutConfig(),
    giftCards: V1_GIFT_TIERS.map((t) => {
      const row = bySlug.get(t.slug);
      return { id: row?.id ?? null, slug: t.slug, title: t.title, cost: row?.creds_cost ?? t.cost, valueGbp: t.valueGbp, brands: GIFT_BRANDS, available: live && inStock(row) };
    }),
    giftCardsLive: live,
  };
}
