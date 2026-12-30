/** @jest-environment node */
// RC1-B: gift cards use explicit catalogue face values only. Never issues real gift cards (provider is mocked).
type Row = Record<string, unknown>;
let reward: Row | null = null;
const rpcCalls: Array<[string, Row]> = [];
let spendResult: Row = { ok: true, redemption_id: 'red-1', creds_spent: 500, balance: 400 };
const updates: Row[] = [];

const fakeAdmin = {
  from: () => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq']) q[m] = () => q;
    q.update = (p: Row) => { updates.push(p); return q; };
    q.maybeSingle = async () => ({ data: reward, error: null });
    q.then = (res: (v: unknown) => unknown) => res({ data: null, error: null });
    return q;
  },
  rpc: async (name: string, args: Row) => { rpcCalls.push([name, args]); return { data: name === 'redeem_reward_atomic' ? spendResult : { balance: 900 }, error: null }; },
  auth: { admin: { getUserById: async () => ({ data: { user: { email: 'a@b.co' } } }) } },
};
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => fakeAdmin }));
const placeOrder = jest.fn();
jest.mock('@/lib/tremendous/client', () => ({
  isTremendousConfigured: () => true,
  placeTremendousOrder: (...a: unknown[]) => placeOrder(...a),
}));

import { parseFaceValueGbp } from '@/lib/rewards/face-value';
import { redeemGiftCard } from '@/lib/rewards/redeem';

const base = { id: 'r1', channel: 'tremendous', is_active: true };
beforeEach(() => {
  rpcCalls.length = 0; updates.length = 0; placeOrder.mockReset();
  spendResult = { ok: true, redemption_id: 'red-1', creds_spent: 500, balance: 400 };
  reward = { ...base, gift_value_gbp: 5 };
});

describe('parseFaceValueGbp', () => {
  it('accepts explicit positive values in whole pence', () => {
    expect(parseFaceValueGbp(5)).toBe(5);
    expect(parseFaceValueGbp('10.00')).toBe(10);
    expect(parseFaceValueGbp(25)).toBe(25);
  });
  it.each([null, undefined, '', 0, -5, NaN, Infinity, 'abc', true, 5.005, 100000])('rejects %p', (v) => {
    expect(parseFaceValueGbp(v)).toBeNull();
  });
});

describe('redeemGiftCard face value', () => {
  it('valid redemption debits once, orders the catalogue value and marks fulfilled', async () => {
    placeOrder.mockResolvedValue({ ok: true, orderId: 'ord-1' });
    const r = await redeemGiftCard('u1', 'r1', 'key-12345678');
    expect(r).toMatchObject({ ok: true, spent: 500, balance: 400 });
    expect(placeOrder).toHaveBeenCalledWith(expect.objectContaining({ amountGbp: 5, externalId: 'red-1' }));
    expect(rpcCalls.map(([n]) => n)).toEqual(['redeem_reward_atomic']);
    expect(updates).toContainEqual(expect.objectContaining({ status: 'fulfilled', order_id: 'ord-1' }));
  });

  it.each([null, 0, -10, 'x'])('rejects a missing or invalid face value (%p) with no debit and no order', async (v) => {
    reward = { ...base, gift_value_gbp: v };
    const r = await redeemGiftCard('u1', 'r1', 'key-12345678');
    expect(r).toMatchObject({ ok: false, code: 'invalid_face_value' });
    expect(rpcCalls).toHaveLength(0);
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('insufficient balance returns 402 and orders nothing', async () => {
    spendResult = { ok: false, error: 'insufficient_creds', balance: 10, cost: 500 };
    const r = await redeemGiftCard('u1', 'r1', 'key-12345678');
    expect(r).toMatchObject({ ok: false, status: 402, code: 'insufficient_creds' });
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('a duplicate request (repeat) never orders twice', async () => {
    spendResult = { ok: true, redemption_id: 'red-1', creds_spent: 500, balance: 400, repeat: true, status: 'fulfilled' };
    const r = await redeemGiftCard('u1', 'r1', 'key-12345678');
    expect(r).toMatchObject({ ok: true, repeat: true });
    expect(placeOrder).not.toHaveBeenCalled();
  });

  it('provider failure refunds the Scores through the refund RPC (transaction consistency)', async () => {
    placeOrder.mockResolvedValue({ ok: false, error: 'provider down' });
    const r = await redeemGiftCard('u1', 'r1', 'key-12345678');
    expect(r).toMatchObject({ ok: false, code: 'order_failed' });
    expect(rpcCalls.map(([n]) => n)).toEqual(['redeem_reward_atomic', 'refund_reward_redemption']);
    expect(updates.find((u) => u.status === 'fulfilled')).toBeUndefined();
  });

  it('a thrown provider error also refunds', async () => {
    placeOrder.mockRejectedValue(new Error('network'));
    const r = await redeemGiftCard('u1', 'r1', 'key-12345678');
    expect(r).toMatchObject({ ok: false, code: 'order_failed' });
    expect(rpcCalls.map(([n]) => n)).toContain('refund_reward_redemption');
  });
});
