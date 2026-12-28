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
  }, {
    promotionId: 88001,
    type: 'voucher',
    advertiser: { id: 11, name: 'Other Brand', joined: true },
    title: '10% Off',
    description: '10% Off',
    terms: '10% Off',
    status: 'active',
    url: 'https://other.example/',
    urlTracking: 'https://www.awin1.com/cread.php?awinmid=11&awinaffid=3107853&ued=https%3A%2F%2Fother.example%2F',
    voucher: { code: 'OTHER99' },
    endDate: '2030-12-31T18:15:00+00:00',
  }, {
    promotionId: 88002,
    type: 'deal',
    advertiser: { id: 12, name: 'Deal Brand', joined: true },
    title: 'Sale on kit',
    description: 'Sale on kit',
    terms: 'While stocks last',
    status: 'active',
    url: 'https://deal.example/',
    urlTracking: 'https://www.awin1.com/cread.php?awinmid=12&awinaffid=3107853&ued=https%3A%2F%2Fdeal.example%2F',
    endDate: '2030-12-31T18:15:00+00:00',
  }],
});

const walletTotal = () => Number(tables.creds_wallet[0].flexi_balance) + Number(tables.creds_wallet[0].reward_balance);

function expectNoSecrets(out: Awaited<ReturnType<typeof unlockOffer>>, secrets: string[]) {
  expect(out.ok).toBe(false);
  const dumped = JSON.stringify(out);
  for (const secret of secrets) expect(dumped).not.toContain(secret);
  if (out.ok) {
    expect(out.voucherCode).toBeFalsy();
    expect(out.url).toBeFalsy();
  }
}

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
    const gains = out.offers.find((o) => o.promotionId === 2944742);
    expect(out.offers).toHaveLength(3);
    expect(gains?.hasVoucherCode).toBe(true);
    expect(gains?.unlocked).toBe(false);
    expect(gains?.usageType).toBe('repeatable');
    expect(gains?.maxUses).toBeNull();
    expect(gains?.usageLabel).toBe('Unlimited uses');
    expect(gains?.terms).toBe('25% Off All orders Over £60');
    expect(JSON.stringify(out)).not.toContain('GAINS25');
    expect(JSON.stringify(out)).not.toContain('OTHER99');
    expect(gains?.shopUrl).toBeUndefined();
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
    const gains = out.offers.find((o) => o.promotionId === 2944742);
    expect(gains?.unlocked).toBe(true);
    expect(gains?.voucherCode).toBe('GAINS25');
    expect(gains?.shopUrl).toContain('clickref=shiftup_user-9_2944742');
    expect(out.offers.find((o) => o.promotionId === 88001)?.unlocked).toBe(false);
    expect(JSON.stringify(out)).not.toContain('OTHER99');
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

  it('a genuine retry of the same offer and key returns the saved code and URL without charging twice', async () => {
    rpcImpl = () => ({
      data: {
        ok: true, repeat: true, redemption_id: 'redA', creds_spent: 20, balance: 50,
        voucher_code: 'GAINS25', awin_promotion_id: 2944742,
        fulfilment_data: { awin_promotion_id: 2944742, voucher_code: 'GAINS25', shop_url: 'https://tracked.example/a' },
      },
    });
    const before = walletTotal();
    const out = await unlockOffer('user-9', 2944742, 'idem-same-key');
    expect(rpcCalls[0][0]).toBe('unlock_awin_promotion_atomic');
    expect(out).toMatchObject({ ok: true, repeat: true, spent: 0, voucherCode: 'GAINS25', url: 'https://tracked.example/a' });
    expect(walletTotal()).toBe(before);
  });
});

describe('an idempotency key cannot unlock a different offer', () => {
  const offerA = {
    id: 'redA', user_id: 'user-9', reward_id: 'cat-a', status: 'fulfilled', creds_spent: 20, voucher_token: 'GAINS25',
    awin_promotion_id: 2944742, idempotency_key: 'idem-reuse-key',
    fulfilment_data: { awin_promotion_id: 2944742, voucher_code: 'GAINS25', shop_url: 'https://tracked.example/a' },
  };

  it('unlocking offer B with offer A\'s key returns no code, no shop URL, and no extra charge', async () => {
    tables.reward_redemptions = [offerA];
    rpcImpl = () => ({
      data: {
        ok: true, repeat: true, redemption_id: 'redA', creds_spent: 20, balance: 50,
        voucher_code: 'GAINS25', awin_promotion_id: 2944742,
        fulfilment_data: offerA.fulfilment_data,
      },
    });
    const before = walletTotal();
    const out = await unlockOffer('user-9', 88001, 'idem-reuse-key');
    expect(out).toMatchObject({ ok: false, status: 409, code: 'idempotency_conflict' });
    expectNoSecrets(out, ['GAINS25', 'OTHER99', 'tracked.example/a', 'other.example', 'clickref=shiftup_user-9_88001']);
    expect(walletTotal()).toBe(before);
    expect(tables.reward_redemptions).toHaveLength(1);
  });

  it('does not fall back to offer B\'s live code when the stored voucher on A is empty', async () => {
    tables.reward_redemptions = [{
      id: 'redDeal', user_id: 'user-9', reward_id: 'cat-deal', status: 'fulfilled', creds_spent: 20, voucher_token: null,
      awin_promotion_id: 88002, idempotency_key: 'idem-reuse-key',
      fulfilment_data: { awin_promotion_id: 88002, voucher_code: null, shop_url: 'https://tracked.example/deal' },
    }];
    rpcImpl = () => ({
      data: {
        ok: true, repeat: true, redemption_id: 'redDeal', creds_spent: 20, balance: 50,
        voucher_code: null, awin_promotion_id: 88002,
        fulfilment_data: { awin_promotion_id: 88002, voucher_code: null, shop_url: 'https://tracked.example/deal' },
      },
    });
    const before = walletTotal();
    const out = await unlockOffer('user-9', 88001, 'idem-reuse-key');
    expect(out).toMatchObject({ ok: false, status: 409, code: 'idempotency_conflict' });
    expectNoSecrets(out, ['OTHER99', 'tracked.example/deal', 'deal.example', 'clickref=shiftup_user-9_88001']);
    expect(walletTotal()).toBe(before);
  });

  it('treats a gift-card redemption with the same key as a conflict, not a free unlock', async () => {
    tables.reward_redemptions = [{
      id: 'redGift', user_id: 'user-9', reward_id: 'gift-5', status: 'pending', creds_spent: 500, voucher_token: null,
      idempotency_key: 'idem-reuse-key', fulfilment_data: { channel: 'tremendous' },
    }];
    rpcImpl = () => ({
      data: {
        ok: true, repeat: true, redemption_id: 'redGift', creds_spent: 500, balance: 50,
        voucher_code: null, fulfilment_data: { channel: 'tremendous' },
      },
    });
    const before = walletTotal();
    const out = await unlockOffer('user-9', 88001, 'idem-reuse-key');
    expect(out).toMatchObject({ ok: false, status: 409, code: 'idempotency_conflict' });
    expectNoSecrets(out, ['OTHER99', 'clickref=shiftup_user-9_88001', 'other.example']);
    expect(walletTotal()).toBe(before);
  });

  it('honours an idempotency_conflict from the database without leaking secrets', async () => {
    tables.reward_redemptions = [offerA];
    rpcImpl = () => ({ data: { ok: false, error: 'idempotency_conflict' } });
    const before = walletTotal();
    const out = await unlockOffer('user-9', 88001, 'idem-reuse-key');
    expect(out).toMatchObject({ ok: false, status: 409, code: 'idempotency_conflict' });
    expectNoSecrets(out, ['GAINS25', 'OTHER99', 'clickref=shiftup_user-9_88001']);
    expect(walletTotal()).toBe(before);
  });

  it('still returns a paid offer when the member already unlocked it, even with a reused key', async () => {
    tables.reward_redemptions = [
      offerA,
      {
        id: 'redB', user_id: 'user-9', reward_id: 'cat-b', status: 'fulfilled', creds_spent: 20, voucher_token: 'OTHER99',
        awin_promotion_id: 88001, idempotency_key: 'idem-offer-b',
        fulfilment_data: { awin_promotion_id: 88001, voucher_code: 'OTHER99', shop_url: 'https://tracked.example/b' },
      },
    ];
    const out = await unlockOffer('user-9', 88001, 'idem-reuse-key');
    expect(out).toMatchObject({ ok: true, repeat: true, spent: 0, voucherCode: 'OTHER99', url: 'https://tracked.example/b' });
    expect(rpcCalls).toHaveLength(0);
  });
});

describe('fallback redeem_reward_atomic path', () => {
  const missingUnlock = { data: null, error: { message: 'Could not find the function unlock_awin_promotion_atomic' } };

  it('unlocking offer B with offer A\'s key returns no code, no shop URL, and no extra charge', async () => {
    tables.rewards_catalogue = [
      { id: 'cat-a', slug: 'awin-promo-2944742' },
      { id: 'cat-b', slug: 'awin-promo-88001' },
    ];
    tables.reward_redemptions = [{
      id: 'redA', user_id: 'user-9', reward_id: 'cat-a', status: 'fulfilled', creds_spent: 20, voucher_token: 'GAINS25',
      idempotency_key: 'idem-reuse-key',
      fulfilment_data: { awin_promotion_id: 2944742, voucher_code: 'GAINS25', shop_url: 'https://tracked.example/a' },
    }];
    rpcImpl = (name) => name === 'unlock_awin_promotion_atomic'
      ? missingUnlock
      : { data: { ok: true, repeat: true, redemption_id: 'redA', creds_spent: 20, balance: 50, status: 'fulfilled' } };
    const before = walletTotal();
    const out = await unlockOffer('user-9', 88001, 'idem-reuse-key');
    expect(rpcCalls.map(([n]) => n)).toEqual(['unlock_awin_promotion_atomic', 'redeem_reward_atomic']);
    expect(out).toMatchObject({ ok: false, status: 409, code: 'idempotency_conflict' });
    expectNoSecrets(out, ['GAINS25', 'OTHER99', 'tracked.example/a', 'clickref=shiftup_user-9_88001']);
    expect(walletTotal()).toBe(before);
    expect(tables.reward_redemptions[0].voucher_token).toBe('GAINS25');
    expect(tables.reward_redemptions[0].fulfilment_data).toMatchObject({ awin_promotion_id: 2944742 });
  });

  it('a genuine fallback retry of the same offer returns the saved code and URL without charging twice', async () => {
    tables.rewards_catalogue = [{ id: 'cat-b', slug: 'awin-promo-88001' }];
    tables.reward_redemptions = [{
      id: 'redB', user_id: 'user-9', reward_id: 'cat-b', status: 'fulfilled', creds_spent: 20, voucher_token: 'OTHER99',
      idempotency_key: 'idem-same-key',
      fulfilment_data: { awin_promotion_id: 88001, voucher_code: 'OTHER99', shop_url: 'https://tracked.example/b' },
    }];
    rpcImpl = (name) => name === 'unlock_awin_promotion_atomic'
      ? missingUnlock
      : { data: { ok: true, repeat: true, redemption_id: 'redB', creds_spent: 20, balance: 50, status: 'fulfilled' } };
    const before = walletTotal();
    const out = await unlockOffer('user-9', 88001, 'idem-same-key');
    expect(out).toMatchObject({ ok: true, repeat: true, spent: 0, voucherCode: 'OTHER99', url: 'https://tracked.example/b' });
    expect(walletTotal()).toBe(before);
  });
});
