/**
 * RC2-A: club-funded Scores packs cost GBP 5 per 500 Scores, derived on the server.
 * Decision: RC2 owner register (future club-funded pack pricing). No real Stripe call is made.
 */
import { readFileSync } from 'node:fs';
import {
  PACK_PRICE_PENCE_PER_UNIT,
  SCORES_PER_PACK_UNIT,
  checkoutMatchesPurchase,
  isSellablePackAmount,
  packPricePence,
  withPolicyPrice,
} from '@/lib/scores/pack-pricing';

type Row = Record<string, unknown>;
const calls: { table: string; op: string; payload?: Row; filters: Row }[] = [];
let packRow: Row | null;
let purchaseRow: Row | null;
let stripeParams: Record<string, unknown> | null;
let rpcCalls: { fn: string; args: Row }[];

function builder(table: string) {
  const state = { table, op: 'select', payload: undefined as Row | undefined, filters: {} as Row };
  const b: Record<string, unknown> = {};
  const done = () => { calls.push({ ...state }); };
  b.select = () => b;
  b.insert = (p: Row) => { state.op = 'insert'; state.payload = p; return b; };
  b.update = (p: Row) => { state.op = 'update'; state.payload = p; return b; };
  b.eq = (k: string, v: unknown) => { state.filters[k] = v; return b; };
  b.order = () => b;
  b.limit = () => b;
  b.maybeSingle = async () => {
    done();
    if (table === 'scores_packs') return { data: packRow };
    if (table === 'scores_pack_purchases') return { data: purchaseRow };
    if (table === 'clubs') return { data: { name: 'Test CC' } };
    return { data: null };
  };
  b.single = async () => { done(); return { data: { id: 'purchase-1' }, error: null }; };
  b.then = (res: (v: unknown) => unknown) => { done(); return Promise.resolve({ data: table === 'scores_packs' ? [packRow] : [] , error: null }).then(res); };
  return b;
}

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (t: string) => builder(t),
    rpc: async (fn: string, args: Row) => { rpcCalls.push({ fn, args }); return { data: { ok: true }, error: null }; },
  }),
}));
jest.mock('@/lib/stripe/client', () => ({
  getStripe: () => ({
    checkout: { sessions: { create: async (p: Record<string, unknown>) => { stripeParams = p; return { id: 'cs_test_1', url: 'https://checkout.example/test' }; } } },
  }),
}));

import { createScoresPackCheckout, listScoresPacks } from '@/lib/stripe/scores-packs';
import { handleCheckoutCompleted } from '@/lib/stripe/webhook-handlers';

beforeEach(() => {
  calls.length = 0;
  rpcCalls = [];
  stripeParams = null;
  packRow = { id: 'pack-1', name: 'Starter Pack', scores_amount: 2500, price_pence: 750, is_active: true, description: null };
  purchaseRow = { price_pence: 2500, scores_amount: 2500 };
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('pack price policy', () => {
  it('is 500 pence per 500 Scores, i.e. 1p per Score, with no volume discount', () => {
    expect(PACK_PRICE_PENCE_PER_UNIT).toBe(500);
    expect(SCORES_PER_PACK_UNIT).toBe(500);
    for (const [scores, pence] of [[500, 500], [2500, 2500], [5000, 5000], [10000, 10000], [25000, 25000], [50000, 50000]]) {
      expect(packPricePence(scores)).toBe(pence);
    }
  });
  it('refuses amounts it cannot price', () => {
    for (const bad of [0, -500, 250, 2501, 1.5, NaN, Infinity, '2500', null, undefined]) {
      expect(isSellablePackAmount(bad)).toBe(false);
      expect(packPricePence(bad)).toBeNull();
    }
    expect(withPolicyPrice({ scores_amount: 2501, price_pence: 1 })).toBeNull();
  });
  it('replaces a stale catalogue price with the server price and keeps the quantity', () => {
    expect(withPolicyPrice({ scores_amount: 25000, price_pence: 7500 })).toEqual({ scores_amount: 25000, price_pence: 25000 });
  });
});

describe('checkout is server authoritative', () => {
  it('charges 500 pence per 500 Scores even when the catalogue still holds the old price', async () => {
    await createScoresPackCheckout('club-1', 'pack-1', 'user-1', 'a@example.com');
    const line = (stripeParams!.line_items as { price_data: { unit_amount: number; currency: string } }[])[0];
    expect(line.price_data.unit_amount).toBe(2500);
    expect(line.price_data.currency).toBe('gbp');
    const insert = calls.find((c) => c.table === 'scores_pack_purchases' && c.op === 'insert')!;
    expect(insert.payload).toMatchObject({ scores_amount: 2500, price_pence: 2500, payment_status: 'pending' });
    expect((stripeParams!.metadata as Row).scores_amount).toBe('2500');
  });
  it('preserves the pack quantity', async () => {
    packRow = { ...packRow, scores_amount: 50000, price_pence: 15000 };
    await createScoresPackCheckout('club-1', 'pack-1', 'user-1', 'a@example.com');
    const insert = calls.find((c) => c.table === 'scores_pack_purchases' && c.op === 'insert')!;
    expect(insert.payload).toMatchObject({ scores_amount: 50000, price_pence: 50000 });
  });
  it('refuses a pack that cannot be priced before creating any purchase or session', async () => {
    packRow = { ...packRow, scores_amount: 2501 };
    await expect(createScoresPackCheckout('club-1', 'pack-1', 'user-1', 'a@example.com')).rejects.toThrow('Pack cannot be priced');
    expect(calls.some((c) => c.op === 'insert')).toBe(false);
    expect(stripeParams).toBeNull();
  });
  it('gives every new session a one-hour lifetime so an old-price session cannot linger', async () => {
    const before = Math.floor(Date.now() / 1000);
    await createScoresPackCheckout('club-1', 'pack-1', 'user-1', 'a@example.com');
    const exp = stripeParams!.expires_at as number;
    expect(exp - before).toBeGreaterThanOrEqual(3599);
    expect(exp - before).toBeLessThanOrEqual(3602);
  });
  it('lists packs at the server price, not the stale catalogue price', async () => {
    const packs = await listScoresPacks();
    expect(packs[0]).toMatchObject({ scores_amount: 2500, price_pence: 2500 });
  });
  it('the route takes only club_id and pack_id and never reads a price or quantity from the body', () => {
    const src = readFileSync('src/app/api/club/scores-packs/route.ts', 'utf8');
    expect(src).not.toMatch(/body\.(price|price_pence|amount|scores_amount|quantity|unit_amount)/);
    expect(src).toMatch(/club_admin/);
  });
});

describe('payment confirmation and Scores allocation', () => {
  const session = (over: Record<string, unknown> = {}) => ({
    mode: 'payment',
    amount_total: 2500,
    currency: 'gbp',
    payment_intent: 'pi_test_1',
    metadata: { type: 'scores_pack_purchase', purchase_id: 'purchase-1', scores_amount: '2500' },
    ...over,
  });

  it('credits a matching payment once through the existing RPC', async () => {
    await handleCheckoutCompleted(session() as never);
    expect(rpcCalls).toEqual([{ fn: 'credit_scores_pack', args: { p_purchase_id: 'purchase-1' } }]);
    expect(calls.some((c) => c.op === 'update' && (c.payload as Row).payment_status === 'succeeded')).toBe(true);
  });
  it('a session created at the previous price completes at that price (never silently repriced)', async () => {
    purchaseRow = { price_pence: 750, scores_amount: 2500 };
    await handleCheckoutCompleted(session({ amount_total: 750 }) as never);
    expect(rpcCalls).toHaveLength(1);
  });
  it('does not credit when the amount paid differs from the purchase, and flags it for review', async () => {
    await handleCheckoutCompleted(session({ amount_total: 750 }) as never);
    expect(rpcCalls).toHaveLength(0);
    expect(calls.some((c) => c.op === 'update' && (c.payload as Row).payment_status === 'review')).toBe(true);
    expect(calls.some((c) => c.op === 'update' && (c.payload as Row).payment_status === 'succeeded')).toBe(false);
  });
  it('does not credit when the currency or the Scores amount differs', async () => {
    await handleCheckoutCompleted(session({ currency: 'usd' }) as never);
    await handleCheckoutCompleted(session({ metadata: { type: 'scores_pack_purchase', purchase_id: 'purchase-1', scores_amount: '50000' } }) as never);
    expect(rpcCalls).toHaveLength(0);
  });
  it('does not credit an unknown purchase', async () => {
    purchaseRow = null;
    await handleCheckoutCompleted(session() as never);
    expect(rpcCalls).toHaveLength(0);
  });
  it('checkoutMatchesPurchase reports the reason', () => {
    expect(checkoutMatchesPurchase({ amount_total: 1, currency: 'gbp' }, { price_pence: 2, scores_amount: 500 })).toEqual({ ok: false, reason: 'amount_mismatch' });
    expect(checkoutMatchesPurchase({ amount_total: 500, currency: 'GBP', metadata: { scores_amount: '500' } }, { price_pence: 500, scores_amount: 500 })).toEqual({ ok: true });
  });
});

describe('catalogue migration', () => {
  const sql = readFileSync('supabase/migrations/20261229000002_scores_pack_price_500.sql', 'utf8');
  it('reprices catalogue rows only and never touches purchases, pools, wallets or quantities', () => {
    expect(sql).toMatch(/UPDATE public\.scores_packs\s+SET price_pence = \(scores_amount \/ 500\) \* 500/);
    expect(sql).not.toMatch(/UPDATE\s+(public\.)?(scores_pack_purchases|clubs|merchant_wallets|creds_wallet|scores_ledger|scores_payments)/i);
    expect(sql).not.toMatch(/SET\s+scores_amount/i);
    expect(sql).not.toMatch(/\bDROP\b|\bDELETE\b|\bTRUNCATE\b/i);
  });
});
