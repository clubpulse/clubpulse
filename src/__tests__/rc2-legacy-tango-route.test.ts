/** @jest-environment node */
// RC2-A: the legacy Tango gift-card route enforces an explicit valid face value before any debit or order.
// Decision: RC1 explicit face value requirement, extended in RC2 to cover every redemption path. No real orders: provider mocked.
import { NextRequest } from 'next/server';

type Row = Record<string, unknown>;
let reward: Row | null = null;
const rpcCalls: Array<[string, Row]> = [];
const placeOrder = jest.fn();

const fakeAdmin = {
  from: () => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'update']) q[m] = () => q;
    q.maybeSingle = async () => ({ data: reward, error: null });
    q.then = (res: (v: unknown) => unknown) => res({ data: null, error: null });
    return q;
  },
  rpc: async (name: string, args: Row) => { rpcCalls.push([name, args]); return { data: { ok: true, redemption_id: 'red-1', creds_spent: 500, balance: 400 }, error: null }; },
  auth: { admin: { getUserById: async () => ({ data: { user: { email: 'a@example.test' } } }) } },
};
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => fakeAdmin }));
jest.mock('@/lib/supabase/request-auth', () => ({ getRequestAuth: async () => ({ user: { id: 'u1' } }) }));
jest.mock('@/lib/account/lock', () => ({ refuseIfLocked: async () => null }));
jest.mock('@/lib/tango/client', () => ({ isTangoApiConfigured: () => true, placeTangoOrder: (...a: unknown[]) => placeOrder(...a) }));

import { POST } from '@/app/api/scores/redeem-gift-card/route';

const call = () => POST(new NextRequest('http://localhost/api/scores/redeem-gift-card', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ reward_id: '11111111-1111-4111-8111-111111111111' }),
}));

beforeEach(() => { rpcCalls.length = 0; placeOrder.mockReset(); placeOrder.mockResolvedValue({ ok: true, referenceOrderID: 'ref', reward: {} }); });

describe('legacy Tango redemption route', () => {
  it.each([null, undefined, 0, -5, 'abc', 5.005, 100000, true])('rejects face value %p before debit or order', async (v) => {
    reward = { id: 'r', title: 'Card', creds_cost: 500, tango_utid: 'U1', tango_amount_gbp: v };
    const res = await call();
    expect(res.status).toBe(422);
    expect(rpcCalls).toHaveLength(0);
    expect(placeOrder).not.toHaveBeenCalled();
  });
  it('a valid explicit face value debits once and orders exactly that amount', async () => {
    reward = { id: 'r', title: 'Card', creds_cost: 500, tango_utid: 'U1', tango_amount_gbp: 10 };
    const res = await call();
    expect(res.status).toBe(200);
    expect(rpcCalls.filter(([n]) => n === 'redeem_reward')).toHaveLength(1);
    expect(placeOrder).toHaveBeenCalledWith('U1', 10, 'a@example.test', 'red-1');
  });
  it('never infers a face value from the Scores cost', async () => {
    reward = { id: 'r', title: 'Card', creds_cost: 500, tango_utid: 'U1', tango_amount_gbp: null };
    await call();
    expect(placeOrder).not.toHaveBeenCalled();
  });
});
