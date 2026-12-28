// Server-only: the two ways to spend Scores in V1. Gift cards spend through redeem_reward_atomic. Live Awin offers
// spend through unlock_awin_promotion_atomic (or the same atomic redeem after a catalogue upsert if that RPC is not
// applied yet). An idempotency key and (user, promotion) uniqueness make a double tap spend once. A key may only
// replay the redemption it originally created.
import { randomUUID } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { isTremendousConfigured, placeTremendousOrder } from '@/lib/tremendous/client';
import { GIFT_SOON_NOTE } from '@/lib/rewards/v1';
import { livePromotionForUnlock } from '@/lib/rewards/offers';
import { OFFER_UNLOCK_COST, withClickref, type LiveAwinPromotion } from '@/lib/awin/promotions';

export type RedeemOutcome =
  | { ok: true; redemptionId: string; spent: number; balance: number; url?: string; voucherCode?: string | null; advertiserName?: string; repeat?: boolean }
  | { ok: false; status: number; code: string; error: string };

type RpcOk = { ok: true; redemption_id: string; creds_spent: number; balance: number; repeat?: boolean; status?: string; reward_id?: string; voucher_code?: string | null; fulfilment_data?: Record<string, unknown> | null; awin_promotion_id?: number | string | null };
type RpcFail = { ok: false; error: 'not_found' | 'out_of_stock' | 'insufficient_creds' | 'idempotency_conflict'; balance?: number; cost?: number };

type RedemptionRow = {
  id: string;
  reward_id?: string | null;
  creds_spent: number;
  voucher_token: string | null;
  fulfilment_data: Record<string, unknown> | null;
  status: string;
  awin_promotion_id?: number | string | null;
};

const keyOf = (k: string | undefined) => (k && k.length >= 8 && k.length <= 100 ? k : randomUUID());

function spendError(r: RpcFail): RedeemOutcome {
  if (r.error === 'insufficient_creds') return { ok: false, status: 402, code: r.error, error: `Not enough Scores. You need ${r.cost} and have ${r.balance}.` };
  if (r.error === 'out_of_stock') return { ok: false, status: 409, code: r.error, error: 'This reward is out of stock.' };
  if (r.error === 'idempotency_conflict') return idempotencyConflict();
  return { ok: false, status: 404, code: 'not_found', error: 'Reward not found.' };
}

function idempotencyConflict(): RedeemOutcome {
  return { ok: false, status: 409, code: 'idempotency_conflict', error: 'This request key was already used for a different reward.' };
}

function promotionIdOf(row: { awin_promotion_id?: unknown; fulfilment_data?: Record<string, unknown> | null }): number | null {
  const column = row.awin_promotion_id;
  if (typeof column === 'number' && column > 0) return column;
  if (typeof column === 'string' && /^\d+$/.test(column)) return Number(column);
  const raw = row.fulfilment_data?.awin_promotion_id;
  if (typeof raw === 'number' && raw > 0) return raw;
  if (typeof raw === 'string' && /^\d+$/.test(raw)) return Number(raw);
  return null;
}

function fulfilmentFor(userId: string, promo: LiveAwinPromotion) {
  const shopUrl = withClickref(promo.urlTracking, userId, promo.promotionId);
  return {
    channel: 'awin',
    awin_promotion_id: promo.promotionId,
    advertiser_id: String(promo.advertiserId),
    advertiser_name: promo.advertiserName,
    title: promo.title,
    url: promo.url ?? '',
    voucher_code: promo.voucherCode,
    shop_url: shopUrl,
  };
}

function savedUnlock(row: { voucher_token?: string | null; fulfilment_data?: Record<string, unknown> | null }, promo: LiveAwinPromotion, userId: string) {
  const data = row.fulfilment_data ?? {};
  const saved = (typeof row.voucher_token === 'string' && row.voucher_token)
    || (typeof data.voucher_code === 'string' ? data.voucher_code : null)
    || promo.voucherCode;
  const url = (typeof data.shop_url === 'string' && data.shop_url) || withClickref(promo.urlTracking, userId, promo.promotionId);
  return { voucherCode: saved, url };
}

async function existingUnlock(userId: string, promotionId: number) {
  const admin = createAdminClient();
  const { data } = await admin
    .from('reward_redemptions')
    .select('id, creds_spent, voucher_token, fulfilment_data, status, awin_promotion_id, reward_id')
    .eq('user_id', userId)
    .in('status', ['pending', 'fulfilled']);
  return ((data ?? []) as RedemptionRow[]).find((row) => promotionIdOf(row) === promotionId) ?? null;
}

async function redemptionById(id: string): Promise<RedemptionRow | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from('reward_redemptions')
    .select('id, reward_id, creds_spent, voucher_token, fulfilment_data, status, awin_promotion_id')
    .eq('id', id)
    .maybeSingle();
  return (data as RedemptionRow | null) ?? null;
}

function rowMatchesOffer(row: RedemptionRow | null, promotionId: number, rewardId?: string | null): boolean {
  if (!row) return false;
  if (promotionIdOf(row) === promotionId) return true;
  return !!rewardId && row.reward_id === rewardId;
}

async function walletBalance(userId: string): Promise<number> {
  const admin = createAdminClient();
  const { data } = await admin.from('creds_wallet').select('flexi_balance, reward_balance').eq('user_id', userId).maybeSingle();
  return Number(data?.flexi_balance ?? 0) + Number(data?.reward_balance ?? 0);
}

async function catalogueIdFor(promo: LiveAwinPromotion): Promise<string | null> {
  const admin = createAdminClient();
  const slug = `awin-promo-${promo.promotionId}`;
  const { data: existing } = await admin.from('rewards_catalogue').select('id').eq('slug', slug).maybeSingle();
  if (existing?.id) return existing.id as string;
  const { data: inserted, error } = await admin.from('rewards_catalogue').insert({
    slug, channel: 'awin', title: promo.advertiserName, description: promo.title, creds_cost: OFFER_UNLOCK_COST,
    category: 'offer', awin_merchant_id: String(promo.advertiserId), deep_link: promo.url ?? promo.urlTracking, is_active: true,
  }).select('id').maybeSingle();
  if (error || !inserted?.id) {
    const { data: again } = await admin.from('rewards_catalogue').select('id').eq('slug', slug).maybeSingle();
    return (again?.id as string | undefined) ?? null;
  }
  return inserted.id as string;
}

function replayUnlock(row: RedemptionRow, promo: LiveAwinPromotion, userId: string, balance: number): RedeemOutcome {
  const saved = savedUnlock(row, promo, userId);
  return {
    ok: true, redemptionId: row.id, spent: 0, balance,
    url: saved.url, voucherCode: saved.voucherCode, advertiserName: promo.advertiserName, repeat: true,
  };
}

/** Unlock a live Awin promotion: verify it on the server, spend 20 Scores once, return the real code and tracked URL. */
export async function unlockOffer(userId: string, promotionId: number, idempotencyKey?: string): Promise<RedeemOutcome> {
  const promo = await livePromotionForUnlock(promotionId);
  if (!promo) return { ok: false, status: 404, code: 'not_found', error: 'Offer not found.' };

  const shopUrl = withClickref(promo.urlTracking, userId, promo.promotionId);
  const already = await existingUnlock(userId, promo.promotionId);
  if (already) {
    const saved = savedUnlock(already, promo, userId);
    return {
      ok: true, redemptionId: already.id, spent: 0, balance: await walletBalance(userId),
      url: saved.url, voucherCode: saved.voucherCode, advertiserName: promo.advertiserName, repeat: true,
    };
  }

  const admin = createAdminClient();
  const fulfilment = fulfilmentFor(userId, promo);
  const key = keyOf(idempotencyKey);
  const rpc = await admin.rpc('unlock_awin_promotion_atomic', {
    p_user_id: userId, p_promotion_id: promo.promotionId, p_idempotency_key: key, p_fulfilment: fulfilment,
  });

  if (!rpc.error && rpc.data) {
    const r = rpc.data as RpcOk | RpcFail;
    if (!r.ok) return spendError(r);
    if (r.repeat) {
      const row = await redemptionById(r.redemption_id);
      const fromRpc = {
        id: r.redemption_id,
        reward_id: r.reward_id ?? row?.reward_id ?? null,
        creds_spent: r.creds_spent,
        voucher_token: r.voucher_code ?? row?.voucher_token ?? null,
        fulfilment_data: r.fulfilment_data ?? row?.fulfilment_data ?? null,
        status: r.status ?? row?.status ?? 'fulfilled',
        awin_promotion_id: r.awin_promotion_id ?? row?.awin_promotion_id ?? null,
      };
      if (!rowMatchesOffer(row, promo.promotionId) && !rowMatchesOffer(fromRpc, promo.promotionId)) return idempotencyConflict();
      const source = row ?? fromRpc;
      return replayUnlock({
        ...fromRpc,
        ...source,
        voucher_token: source.voucher_token || fromRpc.voucher_token,
        fulfilment_data: source.fulfilment_data || fromRpc.fulfilment_data,
      }, promo, userId, r.balance);
    }
    await admin.from('reward_redemptions').update({
      status: 'fulfilled', voucher_token: promo.voucherCode, fulfilment_data: fulfilment,
    }).eq('id', r.redemption_id);
    return { ok: true, redemptionId: r.redemption_id, spent: r.creds_spent, balance: r.balance, url: shopUrl, voucherCode: promo.voucherCode, advertiserName: promo.advertiserName, repeat: r.repeat };
  }
  const missingRpc = !!rpc.error && /does not exist|PGRST202|Could not find the function/i.test(rpc.error.message ?? '');
  if (rpc.error && !missingRpc) return { ok: false, status: 503, code: 'unavailable', error: 'Offers are launching soon. Keep earning Scores.' };

  // Migration not applied yet: spend through the existing atomic redeem, still keyed to this live promotion.
  const rewardId = await catalogueIdFor(promo);
  if (!rewardId) return { ok: false, status: 503, code: 'unavailable', error: 'Offers are launching soon. Keep earning Scores.' };
  const { data, error: rpcError } = await admin.rpc('redeem_reward_atomic', { p_user_id: userId, p_reward_id: rewardId, p_idempotency_key: key });
  if (rpcError) return { ok: false, status: 503, code: 'unavailable', error: 'Offers are launching soon. Keep earning Scores.' };
  const r = data as RpcOk | RpcFail;
  if (!r.ok) return spendError(r);
  if (r.repeat) {
    const row = await redemptionById(r.redemption_id);
    if (!rowMatchesOffer(row, promo.promotionId, rewardId)) return idempotencyConflict();
    return replayUnlock(row as RedemptionRow, promo, userId, r.balance);
  }
  await admin.from('reward_redemptions').update({
    status: 'fulfilled', voucher_token: promo.voucherCode, fulfilment_data: fulfilment,
  }).eq('id', r.redemption_id);
  return { ok: true, redemptionId: r.redemption_id, spent: r.creds_spent, balance: r.balance, url: shopUrl, voucherCode: promo.voucherCode, advertiserName: promo.advertiserName, repeat: r.repeat };
}

/** Redeem a gift card tier: spend, order from Tremendous, and refund the Scores if the order fails. */
export async function redeemGiftCard(userId: string, rewardId: string, idempotencyKey?: string): Promise<RedeemOutcome> {
  if (!isTremendousConfigured()) return { ok: false, status: 503, code: 'launching_soon', error: GIFT_SOON_NOTE };
  const admin = createAdminClient();
  const { data: reward, error } = await admin.from('rewards_catalogue').select('id, channel, gift_value_gbp, is_active').eq('id', rewardId).maybeSingle();
  if (error || !reward || !reward.is_active || reward.channel !== 'tremendous' || !reward.gift_value_gbp) {
    return { ok: false, status: 404, code: 'not_found', error: 'Gift card not found.' };
  }
  const { data, error: rpcError } = await admin.rpc('redeem_reward_atomic', { p_user_id: userId, p_reward_id: rewardId, p_idempotency_key: keyOf(idempotencyKey) });
  if (rpcError) return { ok: false, status: 503, code: 'launching_soon', error: GIFT_SOON_NOTE };
  const r = data as RpcOk | RpcFail;
  if (!r.ok) return spendError(r);
  if (r.repeat) {
    // The same tap again: never order twice. A key that belongs to a different reward is not this gift card.
    const row = await redemptionById(r.redemption_id);
    if (!row || row.reward_id !== rewardId) return idempotencyConflict();
    return r.status === 'refunded'
      ? { ok: false, status: 502, code: 'refunded', error: 'That order could not be completed and your Scores were returned.' }
      : { ok: true, redemptionId: r.redemption_id, spent: r.creds_spent, balance: r.balance, repeat: true };
  }

  const refund = async (why: string): Promise<RedeemOutcome> => {
    const { data: back } = await admin.rpc('refund_reward_redemption', { p_redemption_id: r.redemption_id, p_reason: why.slice(0, 300) });
    const balance = (back as { balance?: number } | null)?.balance ?? r.balance + r.creds_spent;
    return { ok: false, status: 502, code: 'order_failed', error: `Your gift card could not be ordered, so your ${r.creds_spent.toLocaleString('en-GB')} Scores are back (${balance.toLocaleString('en-GB')}). Please try again later.` };
  };

  try {
    const [{ data: user }, { data: profile }] = await Promise.all([
      admin.auth.admin.getUserById(userId),
      admin.from('profiles').select('full_name, display_name').eq('id', userId).maybeSingle(),
    ]);
    const email = user?.user?.email;
    if (!email) return await refund('No email on the account');
    const name = ((profile as { full_name?: string; display_name?: string } | null)?.full_name || (profile as { display_name?: string } | null)?.display_name || email.split('@')[0]).trim();
    const order = await placeTremendousOrder({ externalId: r.redemption_id, amountGbp: Number(reward.gift_value_gbp), name, email });
    if (!order.ok) return await refund(order.error);
    await admin.from('reward_redemptions').update({ status: 'fulfilled', order_id: order.orderId, notes: 'Tremendous order placed' }).eq('id', r.redemption_id);
    return { ok: true, redemptionId: r.redemption_id, spent: r.creds_spent, balance: r.balance };
  } catch (e) {
    return await refund(e instanceof Error ? e.message : 'Order failed');
  }
}
