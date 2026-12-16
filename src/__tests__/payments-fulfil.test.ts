const mockRefund = jest.fn();
const mockEmail = jest.fn((_input: unknown) => Promise.resolve(true));
jest.mock('@/lib/square/client', () => {
  const actual = jest.requireActual('@/lib/square/client') as Record<string, unknown>;
  return { ...actual, refundPayment: (...args: unknown[]) => mockRefund(...args), squareConfigured: () => false };
});
jest.mock('@/lib/email/resend', () => ({ sendEmail: (input: unknown) => mockEmail(input) }));
jest.mock('@/lib/community/notify', () => ({ notify: async () => undefined }));

type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = {};

function matches(row: Row, filters: Array<{ k: string; op: string; v: unknown }>) {
  return filters.every((f) => {
    if (f.op === 'eq') return row[f.k] === f.v;
    if (f.op === 'neq') return row[f.k] !== f.v;
    return (f.v as unknown[]).includes(row[f.k]);
  });
}

function chain(table: string) {
  const filters: Array<{ k: string; op: string; v: unknown }> = [];
  let op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  let payload: Row | null = null;
  let head = false;
  let single = false;
  const done = () => {
    const list = tables[table] ?? [];
    const hits = list.filter((r) => matches(r, filters));
    if (op === 'insert' || op === 'upsert') {
      const row = { ...(payload ?? {}) };
      let rest = list;
      if (op === 'upsert' && table === 'small_group_bookings') rest = list.filter((r) => !(r.session_id === row.session_id && r.user_id === row.user_id));
      if (op === 'upsert' && table === 'player_subscriptions') rest = list.filter((r) => r.user_id !== row.user_id);
      if (op === 'upsert' && table === 'plan_subscriptions') rest = list.filter((r) => !(r.user_id === row.user_id && r.role === row.role));
      tables[table] = [...rest, row];
      return { data: row, error: null, count: 1 };
    }
    if (op === 'update') {
      if (rejectRefundFailedStatus && table === 'square_payments' && payload?.status === 'refund_failed') {
        return { data: null, error: { message: 'new row violates check constraint "square_payments_status_check"', code: '23514' }, count: 0 };
      }
      for (const r of hits) Object.assign(r, payload);
      return { data: hits[0] ? { ...hits[0] } : null, error: null, count: hits.length };
    }
    if (op === 'delete') {
      tables[table] = list.filter((r) => !matches(r, filters));
      return { data: null, error: null };
    }
    if (head) return { data: null, error: null, count: hits.length };
    return { data: single ? (hits[0] ?? null) : hits, error: null, count: hits.length };
  };
  const api: Record<string, unknown> = {};
  api.select = (_c?: string, opts?: { head?: boolean }) => { head = !!opts?.head; return api; };
  api.insert = (row: Row) => { op = 'insert'; payload = row; return api; };
  api.upsert = (row: Row) => { op = 'upsert'; payload = row; return api; };
  api.update = (row: Row) => { op = 'update'; payload = row; return api; };
  api.delete = () => { op = 'delete'; return api; };
  api.eq = (k: string, v: unknown) => { filters.push({ k, op: 'eq', v }); return api; };
  api.neq = (k: string, v: unknown) => { filters.push({ k, op: 'neq', v }); return api; };
  api.in = (k: string, v: unknown) => { filters.push({ k, op: 'in', v }); return api; };
  api.or = () => api;
  api.limit = () => api;
  api.order = () => api;
  api.maybeSingle = () => { single = true; return api; };
  api.single = () => { single = true; return api; };
  api.then = (resolve: (v: unknown) => unknown) => resolve(done());
  return api;
}

const rpcs: Record<string, unknown> = {};
let buyerEmail: string | null = null;
/** Production has not applied migration 000002, so status refund_failed is rejected. */
let rejectRefundFailedStatus = false;
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (table: string) => chain(table),
    rpc: async (name: string) => (Object.prototype.hasOwnProperty.call(rpcs, name) ? { data: rpcs[name], error: null } : { data: null, error: null }),
    auth: { admin: { getUserById: async () => ({ data: { user: buyerEmail ? { email: buyerEmail } : null } }) } },
  }),
}));

import { fulfilPayment, retryFailedRefund, revokePaidPurchase } from '@/lib/payments/fulfil';
import { cancelAndRefund } from '@/lib/payments/small-group';
import { refundIdempotencyKey } from '@/lib/square/client';

const fee = { coachPricePence: 2000, feePence: 100, coachReceivesPence: 1900 };

beforeEach(() => {
  mockRefund.mockReset();
  mockRefund.mockResolvedValue(undefined);
  mockEmail.mockClear();
  buyerEmail = null;
  for (const k of Object.keys(rpcs)) delete rpcs[k];
  for (const k of Object.keys(tables)) delete tables[k];
  rejectRefundFailedStatus = false;
});

describe('fulfilPayment', () => {
  it('does not write a payout when a coach pays their own sheet', async () => {
    tables.square_payments = [{ id: 'pay-self', user_id: 'coach', kind: 'one_to_one', ref_id: 'coach', plan: null, total_pence: 0, status: 'created', breakdown: { coachId: 'coach', fee, scoresUsed: 10000 } }];
    expect(await fulfilPayment('pay-self', null)).toBe(false);
    expect(tables.coach_payout_ledger ?? []).toHaveLength(0);
    expect(tables.square_payments[0].status).not.toBe('paid');
  });

  it('does book an open session, and does not book a full or closed one', async () => {
    tables.small_group_sessions = [{ id: 'open', status: 'published', max_players: 2 }, { id: 'full', status: 'published', max_players: 1 }, { id: 'shut', status: 'cancelled', max_players: 6 }];
    tables.small_group_bookings = [{ id: 'b0', session_id: 'full', user_id: 'other', payment_id: 'old', status: 'paid' }];
    tables.square_payments = [
      { id: 'pay-open', user_id: 'ada', kind: 'small_group', ref_id: 'open', plan: null, total_pence: 1500, status: 'created', breakdown: {} },
      { id: 'pay-full', user_id: 'bea', kind: 'small_group', ref_id: 'full', plan: null, total_pence: 1500, status: 'created', breakdown: {} },
      { id: 'pay-shut', user_id: 'cy', kind: 'small_group', ref_id: 'shut', plan: null, total_pence: 1500, status: 'created', breakdown: {} },
    ];
    expect(await fulfilPayment('pay-open', 'sq-open')).toBe(true);
    expect(tables.small_group_bookings.filter((b) => b.session_id === 'open' && b.status === 'paid')).toHaveLength(1);
    expect(await fulfilPayment('pay-full', 'sq-full')).toBe(false);
    expect(await fulfilPayment('pay-shut', 'sq-shut')).toBe(false);
    expect(tables.small_group_bookings.filter((b) => b.user_id === 'bea' || b.user_id === 'cy')).toHaveLength(0);
    expect(mockRefund).toHaveBeenCalledWith('sq-full', 1500, refundIdempotencyKey('pay-full'), 'SHIFTUP refund');
    expect(tables.square_payments.find((p) => p.id === 'pay-full')?.status).toBe('refunded');
  });

  it('does not grant a second plan when one is already live, and keeps the first plan', async () => {
    tables.player_subscriptions = [{ user_id: 'ada', status: 'active', plan: 'pro', kind: 'individual' }];
    tables.square_payments = [{ id: 'pay-again', user_id: 'ada', kind: 'plan', ref_id: null, plan: 'player:elite', total_pence: 1499, status: 'created', breakdown: {} }];
    expect(await fulfilPayment('pay-again', 'sq-again')).toBe(false);
    expect(tables.player_subscriptions[0]).toMatchObject({ plan: 'pro', status: 'active' });
    expect(tables.square_payments[0].status).toBe('refunded');
    expect(mockRefund).toHaveBeenCalledWith('sq-again', 1499, refundIdempotencyKey('pay-again'), 'SHIFTUP refund');
  });

  it('trusts the database when it refuses the plan, and grants one when it accepts', async () => {
    rpcs.grant_plan_if_clear = false;
    tables.square_payments = [{ id: 'pay-race', user_id: 'ada', kind: 'plan', ref_id: null, plan: 'coach:pro', total_pence: 2000, status: 'created', breakdown: {} }];
    expect(await fulfilPayment('pay-race', 'sq-race')).toBe(false);
    expect(tables.plan_subscriptions ?? []).toHaveLength(0);
    expect(tables.square_payments[0].status).toBe('refunded');

    rpcs.grant_plan_if_clear = true;
    tables.square_payments.push({ id: 'pay-ok', user_id: 'bea', kind: 'plan', ref_id: null, plan: 'player:pro', total_pence: 999, status: 'created', breakdown: {} });
    expect(await fulfilPayment('pay-ok', 'sq-ok')).toBe(true);
    expect(mockRefund).not.toHaveBeenCalledWith('sq-ok', expect.anything(), expect.anything(), expect.anything());
  });

  it('refunds a small-group payment the database did not seat, and keeps one the database did', async () => {
    rpcs.claim_small_group_spot = false;
    tables.square_payments = [{ id: 'pay-out', user_id: 'ada', kind: 'small_group', ref_id: 's1', plan: null, total_pence: 1500, status: 'created', breakdown: {} }];
    expect(await fulfilPayment('pay-out', 'sq-out')).toBe(false);
    expect(tables.small_group_bookings ?? []).toHaveLength(0);
    expect(tables.square_payments[0].status).toBe('refunded');

    rpcs.claim_small_group_spot = true;
    tables.square_payments.push({ id: 'pay-in', user_id: 'bea', kind: 'small_group', ref_id: 's1', plan: null, total_pence: 1500, status: 'created', breakdown: {} });
    expect(await fulfilPayment('pay-in', 'sq-in')).toBe(true);
    expect(tables.square_payments.find((p) => p.id === 'pay-in')?.status).toBe('paid');
  });

  it('keeps a failed refund visible and retries it with the same Square key', async () => {
    buyerEmail = 'ada@example.com';
    tables.small_group_sessions = [{ id: 'full', status: 'published', max_players: 1 }];
    tables.small_group_bookings = [{ id: 'b0', session_id: 'full', user_id: 'other', payment_id: 'old', status: 'paid' }];
    tables.square_payments = [{ id: 'pay-stuck', user_id: 'ada', kind: 'small_group', ref_id: 'full', plan: null, total_pence: 1500, status: 'created', paid_at: null, breakdown: {} }];
    mockRefund.mockRejectedValueOnce(new Error('square down'));
    await expect(fulfilPayment('pay-stuck', 'sq-stuck')).rejects.toThrow(/still due/i);
    const stuck = tables.square_payments[0];
    expect(stuck.status).toBe('refund_failed');
    expect(stuck.paid_at).toEqual(expect.any(String));
    expect(stuck.breakdown).toMatchObject({ refund_pending: true, refund_error: 'square down' });
    expect(mockEmail).toHaveBeenCalledWith(expect.objectContaining({ to: 'ada@example.com', subject: expect.stringMatching(/refund/i) }));

    mockEmail.mockClear();
    await expect(retryFailedRefund('pay-stuck')).resolves.toBe(true);
    expect(tables.square_payments[0].status).toBe('refunded');
    expect(tables.square_payments[0].breakdown).toMatchObject({ refund_pending: false });
    expect(mockRefund).toHaveBeenLastCalledWith('sq-stuck', 1500, refundIdempotencyKey('pay-stuck'), 'SHIFTUP refund');
    expect(mockEmail).not.toHaveBeenCalled();
  });
});

describe('revokePaidPurchase', () => {
  it('does not cancel an existing plan when a refused charge is refunded later', async () => {
    buyerEmail = 'ada@example.com';
    tables.player_subscriptions = [{ user_id: 'ada', status: 'active', plan: 'pro' }];
    tables.promo_codes = [{ id: 'promo-1', redeemed_count: 4 }];
    tables.square_payments = [{ id: 'pay-dup', user_id: 'ada', kind: 'plan', ref_id: null, plan: 'player:elite', total_pence: 1499, status: 'created', breakdown: { promoId: 'promo-1' } }];

    // Migration 000002 is not applied: refund_failed is rejected and the row stays paid with the flag.
    rejectRefundFailedStatus = true;
    mockRefund.mockRejectedValueOnce(new Error('square down'));
    await expect(fulfilPayment('pay-dup', 'sq-dup')).rejects.toThrow(/still due/i);
    const stuck = tables.square_payments[0];
    expect(stuck.status).toBe('paid');
    expect(stuck.breakdown).toMatchObject({ promoId: 'promo-1', refund_pending: true });
    expect(tables.player_subscriptions[0]).toMatchObject({ plan: 'pro', status: 'active' });
    expect(tables.promo_codes[0].redeemed_count).toBe(4);

    expect(await revokePaidPurchase('sq-dup', 100)).toBe(false);
    expect(tables.player_subscriptions[0].status).toBe('active');
    expect(stuck.status).toBe('paid');

    expect(await revokePaidPurchase('sq-dup', 1499)).toBe(true);
    expect(stuck.status).toBe('refunded');
    expect(stuck.breakdown).toMatchObject({ refund_pending: false });
    expect(tables.player_subscriptions[0]).toMatchObject({ plan: 'pro', status: 'active' });
    expect(tables.promo_codes[0].redeemed_count).toBe(4);

    // After migration 000002 the same charge is refund_failed. A later Square refund still must not take the plan.
    tables.square_payments.push({
      id: 'pay-dup2', user_id: 'ada', kind: 'plan', ref_id: null, plan: 'player:elite', total_pence: 1499,
      status: 'refund_failed', square_payment_id: 'sq-dup2', breakdown: { promoId: 'promo-1', refund_pending: true, refund_error: 'square down' },
    });
    expect(await revokePaidPurchase('sq-dup2', 1499)).toBe(true);
    expect(tables.square_payments.find((p) => p.id === 'pay-dup2')).toMatchObject({ status: 'refunded', breakdown: { refund_pending: false } });
    expect(tables.player_subscriptions[0].status).toBe('active');
    expect(tables.promo_codes[0].redeemed_count).toBe(4);
  });


  it('cancels the plan and drops an unpaid coach payout on a full refund', async () => {
    tables.square_payments = [{ id: 'pay-plan', user_id: 'ada', kind: 'plan', ref_id: null, plan: 'player:pro', total_pence: 999, status: 'paid', square_payment_id: 'sq-plan', breakdown: { promoId: 'promo-1' } }];
    tables.player_subscriptions = [{ user_id: 'ada', status: 'active', plan: 'pro' }];
    tables.promo_codes = [{ id: 'promo-1', redeemed_count: 2 }];
    expect(await revokePaidPurchase('sq-plan', 100)).toBe(false);
    expect(tables.player_subscriptions[0].status).toBe('active');
    expect(await revokePaidPurchase('sq-plan', 999)).toBe(true);
    expect(tables.square_payments[0].status).toBe('refunded');
    expect(tables.player_subscriptions[0].status).toBe('canceled');
    expect(tables.promo_codes[0].redeemed_count).toBe(1);

    tables.square_payments.push({ id: 'pay-coach', user_id: 'ada', kind: 'one_to_one', ref_id: 'coach', plan: null, total_pence: 2000, status: 'paid', square_payment_id: 'sq-coach', breakdown: { coachId: 'coach', fee } });
    tables.coach_payout_ledger = [{ payment_id: 'pay-coach', state: 'pending', amount_pence: 1900 }, { payment_id: 'pay-coach', state: 'paid', amount_pence: 1 }];
    expect(await revokePaidPurchase('sq-coach')).toBe(true);
    expect(tables.coach_payout_ledger.map((r) => r.state)).toEqual(['paid']);
  });
});

describe('cancelAndRefund', () => {
  it('can be retried after a failed refund, with the same Square idempotency key', async () => {
    tables.small_group_sessions = [{ id: 's1', title: 'Nets', status: 'published' }];
    tables.small_group_bookings = [{ id: 'b1', session_id: 's1', user_id: 'ada', payment_id: 'pay-1', status: 'paid' }];
    tables.square_payments = [{ id: 'pay-1', user_id: 'ada', kind: 'small_group', ref_id: 's1', plan: null, total_pence: 1500, status: 'paid', square_payment_id: 'sq-1', breakdown: {} }];
    tables.coach_payout_ledger = [{ source_kind: 'small_group', source_id: 's1', state: 'pending' }];
    mockRefund.mockRejectedValueOnce(new Error('square down'));
    const first = await cancelAndRefund('s1');
    expect(first).toEqual({ ok: false, error: '1 refunds need a retry.', status: 502 });
    expect(tables.small_group_sessions[0].status).toBe('cancelled');
    expect(tables.small_group_bookings[0].status).toBe('paid');

    const second = await cancelAndRefund('s1');
    expect(second.ok).toBe(true);
    expect(tables.small_group_bookings[0].status).toBe('refunded');
    expect(tables.square_payments[0].status).toBe('refunded');
    expect(tables.coach_payout_ledger).toHaveLength(0);
    expect(mockRefund).toHaveBeenNthCalledWith(1, 'sq-1', 1500, refundIdempotencyKey('pay-1'), 'Small-group session cancelled');
    expect(mockRefund).toHaveBeenNthCalledWith(2, 'sq-1', 1500, refundIdempotencyKey('pay-1'), 'Small-group session cancelled');
  });

  it('refuses a completed session', async () => {
    tables.small_group_sessions = [{ id: 's2', title: 'Done', status: 'completed' }];
    expect(await cancelAndRefund('s2')).toEqual({ ok: false, error: 'This session cannot be cancelled.', status: 409 });
  });
});
