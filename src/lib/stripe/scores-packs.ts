/**
 * Scores Pack purchasing via Stripe Checkout (destination charges).
 *
 * Flow:
 *   1. Club admin picks a pack → createScoresPackCheckout()
 *   2. Stripe Checkout opens → club pays
 *   3. Webhook fires checkout.session.completed → mark purchase as succeeded
 *   4. credit_scores_pack RPC credits Scores to club pool
 *
 * Destination charges:
 *   - Total goes to the platform account
 *   - 5% application_fee is retained by SHIFTUP
 *   - Net (95%) is transferred to the club's connected Stripe account
 *
 * But wait — the club is BUYING Scores from the platform, so the money
 * stays with SHIFTUP. No transfer to the club's Connect account.
 * The Connect account is for when the club's own customers pay the club.
 */

import { getStripe } from './client';
import { createAdminClient } from '@/lib/supabase/admin';
import type { ScoresPack } from '@/lib/types/subscription';
import { packPricePence, withPolicyPrice } from '@/lib/scores/pack-pricing';

/** New checkout sessions stay open for one hour, so a session created at an older price cannot linger for days. */
const CHECKOUT_LIFETIME_SECONDS = 60 * 60;

const PLATFORM_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://shiftup.club';

/**
 * Create a Stripe Checkout session for purchasing a Scores pack.
 * Payment goes entirely to the platform (SHIFTUP).
 */
export async function createScoresPackCheckout(
  clubId: string,
  packId: string,
  adminUserId: string,
  adminEmail: string,
): Promise<{ checkoutUrl: string; purchaseId: string }> {
  const stripe = getStripe();
  const admin = createAdminClient();

  // Fetch the pack
  const { data: pack } = await admin
    .from('scores_packs')
    .select('*')
    .eq('id', packId)
    .eq('is_active', true)
    .maybeSingle();

  if (!pack) throw new Error('Pack not found or inactive');
  // The price is derived on the server from the pack's Scores amount (GBP 5 per 500 Scores). Nothing from the browser
  // and not the catalogue's price column is charged; a pack that cannot be priced is refused.
  const priced = withPolicyPrice(pack as ScoresPack);
  if (!priced) throw new Error('Pack cannot be priced');
  const scoresPack = priced;
  const pricePence = packPricePence(scoresPack.scores_amount);
  if (pricePence === null || pricePence !== scoresPack.price_pence) throw new Error('Pack cannot be priced');

  // Get club name for the description
  const { data: club } = await admin
    .from('clubs')
    .select('name')
    .eq('id', clubId)
    .maybeSingle();

  // Create the purchase record (pending)
  const { data: purchase, error: insertErr } = await admin
    .from('scores_pack_purchases')
    .insert({
      club_id: clubId,
      pack_id: packId,
      purchased_by: adminUserId,
      scores_amount: scoresPack.scores_amount,
      price_pence: pricePence,
      payment_status: 'pending',
    })
    .select('id')
    .single();

  if (insertErr || !purchase) throw new Error('Could not create purchase record');

  // Create Checkout session — payment to platform account (no destination)
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: 'gbp',
          unit_amount: pricePence,
          product_data: {
            name: scoresPack.name,
            description: `${scoresPack.scores_amount.toLocaleString()} Scores for ${club?.name ?? 'your club'}`,
            metadata: { pack_id: packId, platform: 'shiftup' },
          },
        },
        quantity: 1,
      },
    ],
    success_url: `${PLATFORM_URL}/admin/club/scores-packs?purchase=success&amount=${scoresPack.scores_amount}`,
    cancel_url: `${PLATFORM_URL}/admin/club/scores-packs?purchase=canceled`,
    metadata: {
      type: 'scores_pack_purchase',
      club_id: clubId,
      pack_id: packId,
      purchase_id: purchase.id,
      scores_amount: String(scoresPack.scores_amount),
    },
    customer_email: adminEmail,
    expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_LIFETIME_SECONDS,
  });

  // Store checkout ID on the purchase
  await admin
    .from('scores_pack_purchases')
    .update({ stripe_checkout_id: session.id })
    .eq('id', purchase.id);

  return { checkoutUrl: session.url!, purchaseId: purchase.id };
}

/**
 * List available Scores packs for purchase.
 */
export async function listScoresPacks(): Promise<ScoresPack[]> {
  const { data } = await createAdminClient()
    .from('scores_packs')
    .select('*')
    .eq('is_active', true)
    .order('sort_order');

  // Show the server-derived price, never a stale catalogue value; a pack that cannot be priced is not offered.
  return ((data ?? []) as ScoresPack[]).flatMap((p) => withPolicyPrice(p) ?? []);
}

/**
 * Get a club's Scores pack purchase history.
 */
export async function getClubPurchaseHistory(clubId: string) {
  const { data } = await createAdminClient()
    .from('scores_pack_purchases')
    .select('*, scores_packs(name)')
    .eq('club_id', clubId)
    .eq('payment_status', 'succeeded')
    .order('created_at', { ascending: false })
    .limit(50);

  return data ?? [];
}
