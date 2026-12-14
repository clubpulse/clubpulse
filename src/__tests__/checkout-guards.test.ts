const fulfilPayment = jest.fn(async () => true);
jest.mock('@/lib/payments/fulfil', () => ({
  fulfilPayment: () => fulfilPayment(),
}));
jest.mock('@/lib/account/lock', () => ({
  accountLockFor: async () => ({ locked: false, reason: null, junior: false, message: null }),
}));
jest.mock('@/lib/square/client', () => ({
  squareConfigured: () => false,
  createPaymentLink: jest.fn(),
  refundPayment: jest.fn(),
  refundIdempotencyKey: (id: string) => `refund-${id}`,
}));

const rows: Record<string, { status?: string } | null> = {};
const inserted: string[] = [];
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const api = {
        select: () => api,
        eq: () => api,
        or: () => api,
        limit: () => api,
        update: () => api,
        insert: () => { inserted.push(table); return api; },
        maybeSingle: async () => ({ data: rows[table] ?? null, error: null }),
        single: async () => ({ data: { id: 'pay-1' }, error: null }),
        then: (resolve: (v: unknown) => unknown) => resolve({ data: null, error: null, count: 0 }),
      };
      return api;
    },
    rpc: async () => ({ data: false, error: null }),
  }),
}));

import { startCheckout } from '@/lib/payments/checkout';

const USER = '11111111-1111-4111-8111-111111111111';

beforeEach(() => {
  fulfilPayment.mockClear();
  inserted.length = 0;
  for (const k of Object.keys(rows)) delete rows[k];
  delete process.env.NEXT_PUBLIC_PLAYER_CHECKOUT;
});

describe('startCheckout guards', () => {
  it('refuses a coach booking themselves before any payment is recorded', async () => {
    const res = await startCheckout(USER, 'coach@example.com', { kind: 'one_to_one', coachId: USER, scores: 10_000_000 });
    expect(res).toEqual({ ok: false, error: 'You cannot book yourself.', status: 403 });
    expect(inserted).toEqual([]);
    expect(fulfilPayment).not.toHaveBeenCalled();
  });

  it('refuses a second player plan, and a player plan while checkout is switched off', async () => {
    const off = await startCheckout(USER, 'a@example.com', { kind: 'plan', role: 'player', plan: 'pro' });
    expect(off).toEqual({ ok: false, error: 'Online payment is not open yet.', status: 403 });

    process.env.NEXT_PUBLIC_PLAYER_CHECKOUT = 'on';
    rows.player_subscriptions = { status: 'active' };
    const again = await startCheckout(USER, 'a@example.com', { kind: 'plan', role: 'player', plan: 'elite' });
    expect(again).toEqual({ ok: false, error: 'You already have a plan. Use "Cancel my plan" to change it.', status: 409 });
    expect(inserted).toEqual([]);
  });

  it('still lets a coach plan through the player switch', async () => {
    const res = await startCheckout(USER, 'a@example.com', { kind: 'plan', role: 'coach', plan: 'pro' });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toBe('Online payment is not switched on yet.');
    expect(inserted).toContain('square_payments');
  });

  it('refuses a second coach plan', async () => {
    rows.plan_subscriptions = { status: 'past_due' };
    const res = await startCheckout(USER, 'a@example.com', { kind: 'plan', role: 'coach', plan: 'pro' });
    expect(res).toEqual({ ok: false, error: 'You already have a plan. Use "Cancel my plan" to change it.', status: 409 });
  });
});
