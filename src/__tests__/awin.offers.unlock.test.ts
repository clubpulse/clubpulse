/** @jest-environment node */

type Row = Record<string, unknown>;

let tables: Record<string, Row[]> = {};
let rpcImpl: (name: string, args: Row) => { data?: unknown; error?: { message: string } | null } = () => ({ data: null, error: { message: 'missing' } });
let rpcCalls: Array<[string, Row]> = [];

function query(table: string) {
  const filters: Array<(r: Row) => boolean> = [];
  let mode: 'select' | 'update' | 'insert' = 'select';
  let patch: Row = {};
  let inserted: Row | null = null;
  const q: Record<string, unknown> = {};
  const self = () => q;
  const rows = () => (tables[table] ?? []).filter((r) => filters.every((f) => f(r)));
  q.select = () => self();
  q.eq = (k: string, v: unknown) => { filters.push((r) => r[k] === v); return self(); };
  q.in = (k: string, vs: unknown[]) => { filters.push((r) => vs.includes(r[k])); return self(); };
  q.update = (p: Row) => { mode = 'update'; patch = p; return self(); };
  q.insert = (p: Row) => { mode = 'insert'; inserted = { id: 'cat-new', ...p }; tables[table] = [...(tables[table] ?? []), inserted]; return self(); };
  q.maybeSingle = async () => ({ data: rows()[0] ?? inserted ?? null, error: null });
  q.then = (res: (v: unknown) => unknown) => {
    if (mode === 'update') {
      for (const r of rows()) Object.assign(r, patch);
      return res({ data: null, error: null });
    }
    return res({ data: rows(), error: null });
  };
  return q;
}

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (t: string) => query(t),
    rpc: async (name: string, args: Row) => { rpcCalls.push([name, args]); return { data: null, error: null, ...rpcImpl(name, args) }; },
  }),
}));

const fetchLive = jest.fn();
const configured = jest.fn();
jest.mock('@/lib/awin/promotions-fetch', () => ({
  fetchLiveAwinPromotions: (...a: unknown[]) => fetchLive(...a),
  awinPromotionsConfigured: (...a: unknown[]) => configured(...a),
}));

import { listMemberOffers } from '@/lib/rewards/offers';
import { unlockOffer } from '@/lib/rewards/redeem';
import { parseLivePromotions } from '@/lib/awin/promotions';

const LIVE = parseLivePromotions({
  data: [{
    promotionId: 2944742,
    type: 'voucher',
    advertiser: { id: 73265, name: 'Gains Nutrition', joined: true },
    title: '25% Off All orders Over £60',
    description: '25% Off All orders Over £60',
    terms: '25% Off All orders Over £60',
    status: 'active',
    url: 'https://gainsnutrition.uk/',
    urlTracking: 'https://www.awin1.com/cread.php?awinmid=73265&awinaffid=3107853&ued=https%3A%2F%2Fgainsnutrition.uk%2F',
    voucher: { code: 'GAINS25' },
    endDate: '2030-12-31T18:15:00+00:00',
  }],
});

beforeEach(() => {
  tables = { reward_redemptions: [], creds_wallet: [{ user_id: 'user-9', flexi_balance: 10, reward_balance: 40 }], rewards_catalogue: [] };
  rpcCalls = [];
  fetchLive.mockReset();
  configured.mockReset();
  configured.mockReturnValue(true);
  fetchLive.mockResolvedValue(LIVE);
  rpcImpl = () => ({ data: { ok: true, redemption_id: 'red1', creds_spent: 20, balance: 30 } });
});

describe('list hides codes and falls back empty', () => {
  it('does not return voucher codes before unlock', async () => {
    const out = await listMemberOffers('user-9');
    expect(out.offers).toHaveLength(1);
    expect(out.offers[0].hasVoucherCode).toBe(true);
    expect(out.offers[0].unlocked).toBe(false);
    expect(out.offers[0].usageType).toBe('repeatable');
    expect(out.offers[0].maxUses).toBeNull();
    expect(out.offers[0].usageLabel).toBe('Unlimited uses');
    expect(out.offers[0].terms).toBe('25% Off All orders Over £60');
    expect(JSON.stringify(out)).not.toContain('GAINS25');
    expect(out.offers[0].shopUrl).toBeUndefined();
  });

  it('returns the empty note when the token is missing or there are no live promotions', async () => {
    configured.mockReturnValue(false);
    expect(await listMemberOffers('user-9')).toEqual({ offers: [], emptyNote: 'New partner offers are being approved — check back soon' });
    configured.mockReturnValue(true);
    fetchLive.mockResolvedValue([]);
    expect((await listMemberOffers('user-9')).offers).toEqual([]);
  });

  it('returns the saved code when this member already unlocked the offer', async () => {
    tables.reward_redemptions = [{
      user_id: 'user-9', status: 'fulfilled', voucher_token: 'GAINS25',
      fulfilment_data: { awin_promotion_id: 2944742, voucher_code: 'GAINS25', shop_url: 'https://www.awin1.com/cread.php?clickref=shiftup_user-9_2944742' },
    }];
    const out = await listMemberOffers('user-9');
    expect(out.offers[0].unlocked).toBe(true);
    expect(out.offers[0].voucherCode).toBe('GAINS25');
    expect(out.offers[0].shopUrl).toContain('clickref=shiftup_user-9_2944742');
  });
});

describe('unlock verifies the live list and does not charge twice', () => {
  it('rejects a promotion that is not on the live joined list', async () => {
    expect(await unlockOffer('user-9', 1)).toMatchObject({ ok: false, status: 404 });
    expect(rpcCalls).toHaveLength(0);
  });

  it('unlocks a live promotion, stores the server-side code, and returns the tracked URL', async () => {
    const out = await unlockOffer('user-9', 2944742, 'idem-0000-0001');
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.voucherCode).toBe('GAINS25');
      expect(out.url).toContain('clickref=shiftup_user-9_2944742');
      expect(out.spent).toBe(20);
    }
    expect(rpcCalls[0][0]).toBe('unlock_awin_promotion_atomic');
    expect(rpcCalls[0][1].p_promotion_id).toBe(2944742);
  });

  it('re-viewing an unlocked offer returns the saved code without calling the spend RPC', async () => {
    tables.reward_redemptions = [{
      id: 'red1', user_id: 'user-9', status: 'fulfilled', creds_spent: 20, voucher_token: 'GAINS25',
      fulfilment_data: { awin_promotion_id: 2944742, voucher_code: 'GAINS25', shop_url: 'https://tracked.example/x' },
    }];
    const out = await unlockOffer('user-9', 2944742, 'idem-0000-0002');
    expect(out).toMatchObject({ ok: true, repeat: true, spent: 0, voucherCode: 'GAINS25', url: 'https://tracked.example/x' });
    expect(rpcCalls).toHaveLength(0);
  });
});
