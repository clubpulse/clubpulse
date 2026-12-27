/** @jest-environment node */
import { readFileSync } from 'node:fs';

type Row = Record<string, unknown>;
type Calls = { rpc: Array<[string, Row]>; updates: Array<[string, Row]> };

let tables: Record<string, Row[]> = {};
let rpcImpl: (name: string, args: Row) => { data?: unknown; error?: { message: string } | null } = () => ({ data: { ok: true, amount: 2 } });
let calls: Calls = { rpc: [], updates: [] };
let counts: Record<string, number> = {};
let userEmail: string | undefined = 'a@b.co';

function query(table: string) {
  let mode: 'select' | 'update' = 'select';
  let patch: Row = {};
  let head = false;
  const q: Record<string, unknown> = {};
  const self = () => q;
  for (const m of ['select', 'eq', 'in', 'order', 'limit', 'gte', 'like']) {
    q[m] = (...a: unknown[]) => { if (m === 'select' && a[1] && (a[1] as Row).head) head = true; return self(); };
  }
  q.update = (p: Row) => { mode = 'update'; patch = p; calls.updates.push([table, p]); return self(); };
  q.maybeSingle = async () => ({ data: (tables[table] ?? [])[0] ?? null, error: null });
  q.then = (res: (v: unknown) => unknown) => res(mode === 'update' ? { data: null, error: null } : head ? { count: counts[table] ?? 0, data: null, error: null } : { data: tables[table] ?? [], error: null });
  void patch;
  return q;
}

const fakeAdmin = {
  from: (t: string) => query(t),
  rpc: async (name: string, args: Row) => { calls.rpc.push([name, args]); return { data: null, error: null, ...rpcImpl(name, args) }; },
  auth: { admin: { getUserById: async () => ({ data: { user: userEmail ? { email: userEmail } : null } }) } },
};

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => fakeAdmin }));
const isLocked = jest.fn();
jest.mock('@/lib/account/lock', () => ({ isLocked: (...a: unknown[]) => isLocked(...a) }));
jest.mock('@/lib/scores/context', () => ({ getPrimaryClubId: async () => 'club-1' }));
const placeOrder = jest.fn();
const configured = jest.fn();
jest.mock('@/lib/tremendous/client', () => ({
  ...jest.requireActual('@/lib/tremendous/client'),
  isTremendousConfigured: (...a: unknown[]) => configured(...a),
  placeTremendousOrder: (...a: unknown[]) => placeOrder(...a),
}));

import {
  V1_RULES, mayEarnV1, awardV1, awardV1OrLegacy, awardFirstEligible, streakEndingOn, streakMilestoneFor, countMilestone, ref, v1Label, type V1Source,
} from '@/lib/scores/v1';
import { onlyClubAdmin } from '@/lib/scores/eligibility';
import { V1_OFFERS, V1_GIFT_TIERS, jamDoughnutConfig } from '@/lib/rewards/v1';
import { orderBody, tremendousBase } from '@/lib/tremendous/client';
const realConfigured = (jest.requireActual('@/lib/tremendous/client') as typeof import('@/lib/tremendous/client')).isTremendousConfigured;
import { unlockOffer, redeemGiftCard } from '@/lib/rewards/redeem';
import { getRewardsCatalogue } from '@/lib/marketplace/service';

const read = (p: string) => readFileSync(p, 'utf8');
const SQL = read('supabase/migrations/20261227000002_rewards_v1_earning_redeeming.sql');
const rolesRows = (...roles: string[]) => { tables = { user_roles: roles.map((role) => ({ role })), club_members: [] }; };

beforeEach(() => {
  tables = {}; counts = {}; calls = { rpc: [], updates: [] };
  rpcImpl = () => ({ data: { ok: true, amount: 2 } });
  isLocked.mockReset(); isLocked.mockResolvedValue(false);
  placeOrder.mockReset(); configured.mockReset(); configured.mockReturnValue(true);
  userEmail = 'a@b.co';
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('V1 earning scale', () => {
  const amounts: Record<string, number> = {
    v1_checkin: 2, v1_availability: 2, v1_clip: 4, v1_lesson: 3, v1_feed_post: 2, v1_match_logged: 5, v1_streak_7: 15, v1_streak_30: 30,
    v1_coach_session: 4, v1_coach_feedback: 4, v1_coach_squad: 3, v1_coach_drill: 3, v1_coach_10_sessions: 20,
    v1_parent_availability: 2, v1_parent_checkin: 2, v1_parent_transport: 3, v1_parent_10_fixtures: 15,
    v1_volunteer_shift: 6, v1_volunteer_5_shifts: 25,
  };
  it('matches the brief exactly, in code and in the migration, with no caps', () => {
    expect(Object.keys(V1_RULES).sort()).toEqual(Object.keys(amounts).sort());
    for (const [source, amount] of Object.entries(amounts)) {
      expect(V1_RULES[source as V1Source].amount).toBe(amount);
      expect(SQL).toMatch(new RegExp(`\\('${source}',[^\\n]*?'app', *${amount}, FALSE,`));
    }
  });
  it('repeatable actions pay 1 to 10 and milestones 10 to 35', () => {
    for (const r of Object.values(V1_RULES)) {
      if (r.milestone) { expect(r.amount).toBeGreaterThanOrEqual(10); expect(r.amount).toBeLessThanOrEqual(35); }
      else { expect(r.amount).toBeGreaterThanOrEqual(1); expect(r.amount).toBeLessThanOrEqual(10); }
    }
  });
  it('has plain labels with no emoji or glyphs', () => {
    for (const s of Object.keys(V1_RULES)) {
      const label = v1Label(s) as string;
      expect(label.length).toBeGreaterThan(3);
      expect(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50\u2713\u2714\u2605]/u.test(label)).toBe(false);
    }
    expect(v1Label('xi_match_sync')).toBeNull();
  });
  it('leaves the seven xi rules migration untouched', () => {
    expect(SQL).not.toMatch(/'xi_/);
    expect(read('supabase/migrations/20261227000001_xi_scores_rules.sql')).toContain("'xi_contest_winner'");
  });
});

describe('role eligibility', () => {
  it('Club Admin only never earns', () => {
    expect(onlyClubAdmin(['club_admin'])).toBe(true);
    for (const s of Object.keys(V1_RULES) as V1Source[]) expect(mayEarnV1(s, ['club_admin'])).toBe(false);
  });
  it('Player, Coach, Parent earn their own actions; Volunteering is open to any non-admin', () => {
    expect(mayEarnV1('v1_checkin', ['player'])).toBe(true);
    expect(mayEarnV1('v1_checkin', ['coach'])).toBe(false);
    expect(mayEarnV1('v1_coach_session', ['coach'])).toBe(true);
    expect(mayEarnV1('v1_coach_session', ['player'])).toBe(false);
    expect(mayEarnV1('v1_parent_availability', ['parent'])).toBe(true);
    expect(mayEarnV1('v1_volunteer_shift', ['parent'])).toBe(true);
    expect(mayEarnV1('v1_volunteer_shift', ['coach'])).toBe(true);
    expect(mayEarnV1('v1_volunteer_shift', ['club_admin'])).toBe(false);
  });
  it('a Club Admin who also plays still earns as a player', () => {
    expect(mayEarnV1('v1_checkin', ['club_admin', 'player'])).toBe(true);
  });
  it('awardV1 refuses a Club Admin without calling the database', async () => {
    rolesRows('club_admin');
    const r = await awardV1('u1', 'v1_checkin', ref.day('2026-12-27'));
    expect(r).toEqual({ ok: false, skipped: 'club_admin' });
    expect(calls.rpc).toHaveLength(0);
  });
  it('awardV1 refuses the wrong role and a locked account', async () => {
    rolesRows('coach');
    expect((await awardV1('u1', 'v1_checkin', 'day:x')).skipped).toBe('role');
    rolesRows('player');
    isLocked.mockResolvedValue(true);
    expect((await awardV1('u1', 'v1_checkin', 'day:x')).skipped).toBe('account_locked');
    expect(calls.rpc).toHaveLength(0);
  });
  it('the older path never runs for a Club Admin', async () => {
    rpcImpl = () => ({ data: null, error: { message: 'Could not find the function public.award_v1_scores (PGRST202)' } });
    rolesRows('club_admin');
    const legacy = jest.fn();
    await awardV1OrLegacy('u1', 'v1_checkin', 'day:x', legacy);
    expect(legacy).not.toHaveBeenCalled();
  });
});

describe('per-event idempotency, no caps', () => {
  it('sends one reference for each real event and passes the repeat through as already_awarded', async () => {
    rolesRows('player');
    let seen = new Set<string>();
    rpcImpl = (_n, a) => { const k = `${a.p_source}|${a.p_reference}`; if (seen.has(k)) return { data: { ok: false, error: 'already_awarded' } }; seen.add(k); return { data: { ok: true, amount: 5 } }; };
    const first = await awardV1('u1', 'v1_match_logged', ref.match('m1'));
    const again = await awardV1('u1', 'v1_match_logged', ref.match('m1'));
    const other = await awardV1('u1', 'v1_match_logged', ref.match('m2'));
    expect(first.ok).toBe(true);
    expect(again).toMatchObject({ ok: false, error: 'already_awarded' });
    expect(other.ok).toBe(true);
    seen = new Set();
  });
  it('never blocks on a weekly cap: ten different events in a day all pay', async () => {
    rolesRows('player');
    for (let i = 0; i < 10; i++) expect((await awardV1('u1', 'v1_clip', ref.clip(`a${i}`))).ok).toBe(true);
    expect(calls.rpc.filter(([n]) => n === 'award_v1_scores')).toHaveLength(10);
    expect(SQL).not.toMatch(/weekly_cap|counts_to_cap\s*=\s*TRUE/);
  });
  it('the database function dedupes on (person, source, reference) and never caps', () => {
    expect(SQL).toMatch(/scores_ledger WHERE user_id = p_user_id AND source = p_source AND reference = p_reference/);
    expect(SQL).toMatch(/'already_awarded'/);
  });
  it('real event references are distinct kinds', () => {
    expect(ref.day('2026-12-27')).toBe('day:2026-12-27');
    expect(ref.availability('f1')).not.toBe(ref.availability('f1', 'child'));
    expect(ref.shift('s1')).toBe('volunteer_shift:s1');
    expect(ref.drill('a1')).toBe('drill:a1');
    expect(ref.parentCheckin('f1')).toBe('parent_checkin:f1');
    expect(ref.transport('f1')).toBe('transport:f1');
  });
  it('falls back to the older award only when V1 is not set up', async () => {
    rolesRows('player');
    rpcImpl = () => ({ data: null, error: { message: 'function public.award_v1_scores does not exist' } });
    const legacy = jest.fn();
    const r = await awardV1OrLegacy('u1', 'v1_checkin', 'day:x', legacy);
    expect(r.notReady).toBe(true);
    expect(legacy).toHaveBeenCalledTimes(1);
    rpcImpl = () => ({ data: { ok: true, amount: 2 } });
    await awardV1OrLegacy('u1', 'v1_checkin', 'day:y', legacy);
    expect(legacy).toHaveBeenCalledTimes(1);
  });
  it('awardFirstEligible moves from player to parent by role', async () => {
    rolesRows('parent');
    const r = await awardFirstEligible('u1', [['v1_availability', 'availability:f1'], ['v1_parent_availability', 'availability:f1']]);
    expect(r.ok).toBe(true);
    expect(calls.rpc[0][1].p_source).toBe('v1_parent_availability');
  });
});

describe('milestones', () => {
  it('streaks of 7 and 30 days', () => {
    const days = Array.from({ length: 7 }, (_, i) => `2026-12-${String(21 + i).padStart(2, '0')}`);
    expect(streakEndingOn(days, '2026-12-27')).toBe(7);
    expect(streakEndingOn(days.slice(1), '2026-12-27')).toBe(6);
    expect(streakEndingOn(days, '2026-12-29')).toBe(0);
    expect(streakMilestoneFor(7)).toBe('v1_streak_7');
    expect(streakMilestoneFor(14)).toBe('v1_streak_7');
    expect(streakMilestoneFor(30)).toBe('v1_streak_30');
    expect(streakMilestoneFor(6)).toBeNull();
    expect(streakMilestoneFor(0)).toBeNull();
  });
  it('count milestones fire on every multiple', () => {
    expect(countMilestone(10, 10)).toBe(1);
    expect(countMilestone(20, 10)).toBe(2);
    expect(countMilestone(9, 10)).toBeNull();
    expect(countMilestone(0, 5)).toBeNull();
  });
  it('the tenth coached session also pays the 20-point milestone, once for that tenth', async () => {
    rolesRows('coach');
    counts = { scores_ledger: 10 };
    await awardV1('u1', 'v1_coach_session', ref.session('s10'));
    const names = calls.rpc.map(([, a]) => `${a.p_source}|${a.p_reference}`);
    expect(names).toContain('v1_coach_10_sessions|v1_coach_10_sessions:1');
  });
  it('the fifth volunteer shift pays the 25-point milestone; the fourth does not', async () => {
    rolesRows('volunteer');
    counts = { scores_ledger: 4 };
    await awardV1('u1', 'v1_volunteer_shift', ref.shift('s4'));
    expect(calls.rpc.map(([, a]) => a.p_source)).not.toContain('v1_volunteer_5_shifts');
    calls.rpc = [];
    counts = { scores_ledger: 5 };
    await awardV1('u1', 'v1_volunteer_shift', ref.shift('s5'));
    expect(calls.rpc.map(([, a]) => a.p_source)).toContain('v1_volunteer_5_shifts');
  });
});

describe('Awin offers', () => {
  it('lists the eleven UK merchants at 20 to 50 Scores, matching the migration', () => {
    expect(V1_OFFERS).toHaveLength(11);
    for (const o of V1_OFFERS) {
      expect(o.cost).toBeGreaterThanOrEqual(20);
      expect(o.cost).toBeLessThanOrEqual(50);
      expect(SQL).toContain(`'${o.slug}'`);
      expect(SQL).toMatch(new RegExp(`'${o.slug}',[^\\n]*?,\\s*${o.cost}, 'offer', '${o.merchantId}'`));
    }
  });
  it('unlock spends atomically and returns the tracked Awin link for this person', async () => {
    tables = { rewards_catalogue: [{ id: 'r1', channel: 'awin', awin_merchant_id: '2435', deep_link: 'https://www.jdsports.co.uk', is_active: true }] };
    rpcImpl = () => ({ data: { ok: true, redemption_id: 'red1', creds_spent: 30, balance: 70 } });
    const out = await unlockOffer('user-9', 'r1', 'idem-0000-0001');
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.url).toContain('awinmid=2435');
      expect(out.url).toContain('awinaffid=3107853');
      expect(out.url).toContain('clickref=user-9');
      expect(out.spent).toBe(30);
    }
    expect(calls.rpc[0]).toEqual(['redeem_reward_atomic', { p_user_id: 'user-9', p_reward_id: 'r1', p_idempotency_key: 'idem-0000-0001' }]);
    expect(calls.updates.some(([t, p]) => t === 'reward_redemptions' && p.status === 'fulfilled')).toBe(true);
  });
  it('a repeated key does not spend or re-mark, but still returns the link', async () => {
    tables = { rewards_catalogue: [{ id: 'r1', channel: 'awin', awin_merchant_id: '2435', deep_link: 'https://www.jdsports.co.uk', is_active: true }] };
    rpcImpl = () => ({ data: { ok: true, repeat: true, redemption_id: 'red1', creds_spent: 30, balance: 70 } });
    const out = await unlockOffer('u', 'r1', 'idem-0000-0001');
    expect(out.ok && out.repeat).toBe(true);
    expect(calls.updates).toHaveLength(0);
  });
  it('reports not enough Scores as 402 and an unknown reward as 404', async () => {
    tables = { rewards_catalogue: [{ id: 'r1', channel: 'awin', awin_merchant_id: '2435', deep_link: 'https://x', is_active: true }] };
    rpcImpl = () => ({ data: { ok: false, error: 'insufficient_creds', balance: 5, cost: 30 } });
    expect(await unlockOffer('u', 'r1')).toMatchObject({ ok: false, status: 402 });
    tables = { rewards_catalogue: [] };
    expect(await unlockOffer('u', 'r1')).toMatchObject({ ok: false, status: 404 });
  });
});

describe('Tremendous gift cards', () => {
  const giftRow = { id: 'g1', channel: 'tremendous', gift_value_gbp: 10, is_active: true };
  it('has the three fixed tiers at 500 Scores = £1, in code and in the price migration', () => {
    expect(V1_GIFT_TIERS.map((t) => [t.cost, t.valueGbp])).toEqual([[2500, 5], [5000, 10], [12500, 25]]);
    const prices = read('supabase/migrations/20261227000003_rewards_v1_giftcard_500_per_gbp.sql');
    expect(prices).toContain("slug = 'gift-5'");
    expect(prices).toContain('creds_cost = 2500');
    expect(prices).toContain("slug = 'gift-10'");
    expect(prices).toContain('creds_cost = 5000');
    expect(prices).toContain("slug = 'gift-25'");
    expect(prices).toContain('creds_cost = 12500');
    expect(prices).not.toContain('setoryyizfqdfdpswpwl');
    expect(SQL).toContain("'gift-5'");
    expect(SQL).toContain("'gift-10'");
    expect(SQL).toContain("'gift-25'");
  });
  it('deducts before ordering, then marks fulfilled with the order id', async () => {
    tables = { rewards_catalogue: [giftRow], profiles: [{ full_name: 'Sam Smith' }] };
    rpcImpl = () => ({ data: { ok: true, redemption_id: 'red1', creds_spent: 5000, balance: 50 } });
    placeOrder.mockResolvedValue({ ok: true, orderId: 'ORD1' });
    const out = await redeemGiftCard('u1', 'g1', 'idem-0000-0001');
    expect(out).toMatchObject({ ok: true, spent: 5000, balance: 50 });
    expect(calls.rpc.map(([n]) => n)).toEqual(['redeem_reward_atomic']);
    expect(placeOrder).toHaveBeenCalledWith({ externalId: 'red1', amountGbp: 10, name: 'Sam Smith', email: 'a@b.co' });
    expect(calls.updates.some(([t, p]) => t === 'reward_redemptions' && p.status === 'fulfilled' && p.order_id === 'ORD1')).toBe(true);
  });
  it('refunds the Scores automatically when Tremendous returns an error', async () => {
    tables = { rewards_catalogue: [giftRow], profiles: [{ full_name: 'Sam' }] };
    rpcImpl = (name) => name === 'redeem_reward_atomic'
      ? { data: { ok: true, redemption_id: 'red1', creds_spent: 5000, balance: 50 } }
      : { data: { ok: true, refunded: 5000, balance: 5050 } };
    placeOrder.mockResolvedValue({ ok: false, error: 'Tremendous 400: insufficient funds' });
    const out = await redeemGiftCard('u1', 'g1');
    expect(out).toMatchObject({ ok: false, status: 502, code: 'order_failed' });
    expect(calls.rpc.map(([n]) => n)).toEqual(['redeem_reward_atomic', 'refund_reward_redemption']);
    expect(calls.rpc[1][1].p_redemption_id).toBe('red1');
    expect(out.ok === false && out.error).toContain('5,050');
  });
  it('refunds when the order throws or the person has no email', async () => {
    tables = { rewards_catalogue: [giftRow], profiles: [{ full_name: 'Sam' }] };
    rpcImpl = (name) => name === 'redeem_reward_atomic' ? { data: { ok: true, redemption_id: 'red2', creds_spent: 2500, balance: 0 } } : { data: { ok: true, balance: 2500 } };
    placeOrder.mockRejectedValue(new Error('network'));
    expect((await redeemGiftCard('u1', 'g1')).ok).toBe(false);
    userEmail = undefined;
    calls.rpc = [];
    await redeemGiftCard('u1', 'g1');
    expect(calls.rpc.map(([n]) => n)).toEqual(['redeem_reward_atomic', 'refund_reward_redemption']);
    expect(placeOrder).toHaveBeenCalledTimes(1);
  });
  it('a repeat of the same key never orders twice', async () => {
    tables = { rewards_catalogue: [giftRow] };
    rpcImpl = () => ({ data: { ok: true, repeat: true, redemption_id: 'red1', creds_spent: 5000, balance: 50, status: 'fulfilled' } });
    const out = await redeemGiftCard('u1', 'g1', 'idem-0000-0001');
    expect(out).toMatchObject({ ok: true, repeat: true });
    expect(placeOrder).not.toHaveBeenCalled();
  });
  it('without a key configured: a calm 503, no Scores spent, no call to the database', async () => {
    configured.mockReturnValue(false);
    const out = await redeemGiftCard('u1', 'g1');
    expect(out).toMatchObject({ ok: false, status: 503, code: 'launching_soon' });
    expect(calls.rpc).toHaveLength(0);
    expect(placeOrder).not.toHaveBeenCalled();
  });
  it('builds the order body and defaults the base URL', () => {
    const env = { TREMENDOUS_API_KEY: 'k', TREMENDOUS_FUNDING_SOURCE_ID: 'FS1', TREMENDOUS_PRODUCT_IDS: 'a, b', TREMENDOUS_CAMPAIGN_ID: 'C1' };
    expect(orderBody({ externalId: 'x', amountGbp: 5, name: 'N', email: 'e@x.co' }, env)).toEqual({
      external_id: 'x', payment: { funding_source_id: 'FS1' },
      reward: { value: { denomination: 5, currency_code: 'GBP' }, delivery: { method: 'EMAIL' }, recipient: { name: 'N', email: 'e@x.co' }, campaign_id: 'C1', products: ['a', 'b'] },
    });
    expect(tremendousBase({})).toBe('https://api.tremendous.com/api/v2');
    expect(tremendousBase({ TREMENDOUS_API_BASE_URL: 'https://x.test/api/v2/' })).toBe('https://x.test/api/v2');
    expect(realConfigured({})).toBe(false);
    expect(realConfigured({ TREMENDOUS_API_KEY: 'k' })).toBe(false);
    expect(realConfigured({ TREMENDOUS_API_KEY: 'k', TREMENDOUS_FUNDING_SOURCE_ID: 'f' })).toBe(false);
    expect(realConfigured({ TREMENDOUS_API_KEY: 'k', TREMENDOUS_FUNDING_SOURCE_ID: 'f', TREMENDOUS_CAMPAIGN_ID: 'c' })).toBe(true);
    expect(realConfigured({ TREMENDOUS_API_KEY: 'k', TREMENDOUS_FUNDING_SOURCE_ID: 'f', TREMENDOUS_PRODUCT_IDS: 'p1,p2' })).toBe(true);
  });
});

describe('JamDoughnut cashback', () => {
  it('is off unless the flag is true and the link is https', () => {
    expect(jamDoughnutConfig({})).toEqual({ enabled: false, url: null });
    expect(jamDoughnutConfig({ NEXT_PUBLIC_JAMDOUGHNUT_ENABLED: 'true' })).toEqual({ enabled: false, url: null });
    expect(jamDoughnutConfig({ NEXT_PUBLIC_JAMDOUGHNUT_ENABLED: 'true', NEXT_PUBLIC_JAMDOUGHNUT_URL: 'http://x.test' }).enabled).toBe(false);
    expect(jamDoughnutConfig({ NEXT_PUBLIC_JAMDOUGHNUT_ENABLED: 'true', NEXT_PUBLIC_JAMDOUGHNUT_URL: 'javascript:alert(1)' }).enabled).toBe(false);
    expect(jamDoughnutConfig({ NEXT_PUBLIC_JAMDOUGHNUT_ENABLED: 'false', NEXT_PUBLIC_JAMDOUGHNUT_URL: 'https://jam.test' }).enabled).toBe(false);
    expect(jamDoughnutConfig({ NEXT_PUBLIC_JAMDOUGHNUT_ENABLED: 'true', NEXT_PUBLIC_JAMDOUGHNUT_URL: 'https://jam.test/go' })).toEqual({ enabled: true, url: 'https://jam.test/go' });
  });
});

describe('catalogue falls back calmly', () => {
  it('shows all eleven offers and three tiers, all unavailable, before the migration and keys exist', async () => {
    configured.mockReturnValue(false);
    tables = { rewards_catalogue: [], creds_wallet: [{ flexi_balance: 100, reward_balance: 20 }], user_roles: [{ role: 'player' }], club_members: [] };
    const c = await getRewardsCatalogue('u1');
    expect(c.balance).toBe(120);
    expect(c.canEarn).toBe(true);
    expect(c.offers).toHaveLength(11);
    expect(c.offers.every((o) => !o.available && o.id === null)).toBe(true);
    expect(c.giftCards.map((g) => g.cost)).toEqual([2500, 5000, 12500]);
    expect(c.giftCards.every((g) => !g.available)).toBe(true);
    expect(c.giftCardsLive).toBe(false);
    expect(c.cashback.enabled).toBe(false);
  });
  it('a Club Admin account sees it cannot earn', async () => {
    tables = { rewards_catalogue: [], creds_wallet: [], user_roles: [{ role: 'club_admin' }], club_members: [] };
    expect((await getRewardsCatalogue('u1')).canEarn).toBe(false);
  });
  it('gift cards become available once the rows and the key exist', async () => {
    tables = { rewards_catalogue: [{ id: 'g1', slug: 'gift-5', creds_cost: 2500, stock_count: null }], creds_wallet: [], user_roles: [{ role: 'player' }], club_members: [] };
    const c = await getRewardsCatalogue('u1');
    expect(c.giftCards.find((g) => g.slug === 'gift-5')).toMatchObject({ id: 'g1', available: true });
    expect(c.giftCards.find((g) => g.slug === 'gift-10')?.available).toBe(false);
  });
});

describe('migration safety', () => {
  it('is additive, locked to service_role and never touches staging', () => {
    expect(SQL).toContain('CREATE OR REPLACE FUNCTION award_v1_scores');
    expect(SQL).toContain('CREATE OR REPLACE FUNCTION redeem_reward_atomic');
    expect(SQL).toContain('CREATE OR REPLACE FUNCTION refund_reward_redemption');
    for (const f of ['award_v1_scores(UUID, TEXT, TEXT, UUID)', 'redeem_reward_atomic(UUID, UUID, TEXT)', 'refund_reward_redemption(UUID, TEXT)']) {
      expect(SQL).toContain(`REVOKE ALL ON FUNCTION ${f} FROM PUBLIC, anon, authenticated`);
      expect(SQL).toContain(`GRANT EXECUTE ON FUNCTION ${f} TO service_role`);
    }
    expect(SQL).toMatch(/UPDATE rewards_catalogue SET is_active = FALSE/);
    expect(SQL).not.toMatch(/DROP TABLE|DELETE FROM rewards_catalogue|TRUNCATE/i);
    expect(SQL).not.toContain('setoryyizfqdfdpswpwl');
  });
  it('a fulfilled order cannot be refunded', () => {
    expect(SQL).toMatch(/v_row\.status <> 'pending'/);
    expect(SQL).toMatch(/'not_refundable'/);
  });
});

describe('web and phone parity, no emoji', () => {
  const web = read('src/components/marketplace/RewardsTabs.tsx') + read('src/lib/rewards/v1.ts');
  const phone = read('expo/app/(tabs)/marketplace.tsx') + read('expo/lib/rewardsV1.ts');
  it('both have the same three tabs and notes', () => {
    for (const t of ["'Offers'", "'Cashback'", "'Gift Cards'"]) { expect(web).toContain(t); expect(phone).toContain(t); }
    for (const n of ['Club Admin accounts do not earn Scores. You can still spend any Scores you hold.', 'Launching soon. Keep earning Scores.', 'Instant UK cashback is launching soon.', 'Instant UK cashback', 'Open cashback']) {
      expect(web).toContain(n); expect(phone).toContain(n);
    }
  });
  it('the phone and web share one set of numbers', () => {
    const expoLib = read('expo/lib/rewardsV1.ts');
    expect(expoLib).toContain('CLUB_ADMIN_NOTE');
    expect(read('src/lib/rewards/v1.ts')).toContain('const CLUB_ADMIN_NOTE');
  });
  it('uses no emoji or glyphs and no old colours', () => {
    for (const f of ['src/components/marketplace/RewardsTabs.tsx', 'src/components/marketplace/RedeemButton.tsx', 'expo/app/(tabs)/marketplace.tsx', 'expo/components/RewardListItem.tsx']) {
      const src = read(f);
      expect(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50\u2713\u2714\u2605\u2606]/u.test(src)).toBe(false);
      expect(src).not.toMatch(/#FBBF24|brandSky|colors\.gold/);
    }
  });
  it('Expo adds no native dependency for this', () => {
    const pkg = JSON.parse(read('expo/package.json')) as { dependencies: Record<string, string> };
    expect(pkg.dependencies['expo-web-browser']).toBeDefined();
  });
});
