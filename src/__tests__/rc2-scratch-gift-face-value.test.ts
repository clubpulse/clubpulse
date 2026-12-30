/** @jest-environment node */
// RC2-A: scratch-card gift-card prizes also require an explicit valid face value before any order.
// Decision: RC1 explicit face value requirement applied to every gift-card path (RC2 brief section 6). Provider mocked; no real order.
type Row = Record<string, unknown>;
let reward: Row | null = null;
const updates: Row[] = [];
const placeOrder = jest.fn();

const fakeAdmin = {
  from: () => {
    const q: Record<string, unknown> = {};
    for (const m of ['select', 'eq', 'in', 'is']) q[m] = () => q;
    q.update = (p: Row) => { updates.push(p); return q; };
    q.maybeSingle = async () => ({ data: reward, error: null });
    q.then = (res: (v: unknown) => unknown) => res({ data: [{ id: 'card-1' }], error: null });
    return q;
  },
  auth: { admin: { getUserById: async () => ({ data: { user: { email: 'a@example.test' } } }) } },
};
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => fakeAdmin }));
jest.mock('@/lib/tango/client', () => ({ isTangoApiConfigured: () => true, placeTangoOrder: (...a: unknown[]) => placeOrder(...a) }));
jest.mock('@/lib/scores/context', () => ({ AGE_GATE_MESSAGE: 'x', getPrimaryClubId: async () => null, isAdultPlayer: async () => true }));

import { fulfilGiftCardPrize } from '@/lib/scratch/service';

beforeEach(() => { updates.length = 0; placeOrder.mockReset(); placeOrder.mockResolvedValue({ ok: true, referenceOrderID: 'ref', reward: {} }); });

describe('scratch-card gift prize face value', () => {
  it.each([null, undefined, 0, -5, 'abc', 5.005, 100000, true])('rejects %p without ordering', async (v) => {
    reward = { tango_utid: 'U1', tango_amount_gbp: v };
    expect(await fulfilGiftCardPrize('u1', 'card-1', 'r1')).toBeNull();
    expect(placeOrder).not.toHaveBeenCalled();
    expect(updates.some((u) => u.fulfilment_status === 'failed')).toBe(true);
  });
  it('orders exactly the explicit catalogue value', async () => {
    reward = { tango_utid: 'U1', tango_amount_gbp: '10.00' };
    await fulfilGiftCardPrize('u1', 'card-1', 'r1');
    expect(placeOrder).toHaveBeenCalledWith('U1', 10, 'a@example.test', 'card-1');
  });
});
