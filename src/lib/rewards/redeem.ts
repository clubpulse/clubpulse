// Server-only: the two ways to spend Scores in V1. Both spend through redeem_reward_atomic (one transaction, an
// idempotency key so a double tap spends once). The gift card route refunds if Tremendous fails.
import { randomUUID } from 'node:crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { buildAwinLink } from '@/lib/awin';
import { isTremendousConfigured, placeTremendousOrder } from '@/lib/tremendous/client';
import { GIFT_SOON_NOTE } from '@/lib/rewards/v1';

export type RedeemOutcome =
  | { ok: true; redemptionId: string; spent: number; balance: number; url?: string; repeat?: boolean }
  | { ok: false; status: number; code: string; error: string };

type RpcOk = { ok: true; redemption_id: string; creds_spent: number; balance: number; repeat?: boolean; status?: string };
type RpcFail = { ok: false; error: 'not_found' | 'out_of_stock' | 'insufficient_creds'; balance?: number; cost?: number };

const keyOf = (k: string | undefined) => (k && k.length >= 8 && k.length <= 100 ? k : randomUUID());

function spendError(r: RpcFail): RedeemOutcome {
  if (r.error === 'insufficient_creds') return { ok: false, status: 402, code: r.error, error: `Not enough Scores. You need ${r.cost} and have ${r.balance}.` };
  if (r.error === 'out_of_stock') return { ok: false, status: 409, code: r.error, error: 'This reward is out of stock.' };
  return { ok: false, status: 404, code: 'not_found', error: 'Reward not found.' };
}

/** Unlock an Awin offer: spend the Scores, record it, return the tracked partner link. */
export async function unlockOffer(userId: string, rewardId: string, idempotencyKey?: string): Promise<RedeemOutcome> {
  const admin = createAdminClient();
  const { data: reward, error } = await admin.from('rewards_catalogue').select('id, channel, awin_merchant_id, deep_link, is_active').eq('id', rewardId).maybeSingle();
  if (error || !reward || !reward.is_active || reward.channel !== 'awin' || !reward.awin_merchant_id || !reward.deep_link) {
    return { ok: false, status: 404, code: 'not_found', error: 'Offer not found.' };
  }
  const { data, error: rpcError } = await admin.rpc('redeem_reward_atomic', { p_user_id: userId, p_reward_id: rewardId, p_idempotency_key: keyOf(idempotencyKey) });
  if (rpcError) return { ok: false, status: 503, code: 'unavailable', error: 'Offers are launching soon. Keep earning Scores.' };
  const r = data as RpcOk | RpcFail;
  if (!r.ok) return spendError(r);
  const url = buildAwinLink(reward.awin_merchant_id as string, reward.deep_link as string, userId);
  if (!r.repeat) await admin.from('reward_redemptions').update({ status: 'fulfilled', fulfilment_data: { channel: 'awin', merchant_id: reward.awin_merchant_id } }).eq('id', r.redemption_id);
  return { ok: true, redemptionId: r.redemption_id, spent: r.creds_spent, balance: r.balance, url, repeat: r.repeat };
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
    // The same tap again: never order twice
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
