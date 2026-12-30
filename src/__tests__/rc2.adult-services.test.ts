// RC2-B: adult-only commercial services are enforced on the server, not by hiding a menu link.
import fs from 'fs';
import path from 'path';

const mockLock = jest.fn();
jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({ accountLockFor: (...a: unknown[]) => mockLock(...a) }));
const rpc = jest.fn(async () => ({ data: { ok: true, scores_donated: 100, pence_value: 100, pounds: 1, scores_applied: 1, pence_offset: 1, pounds_offset: 1, scores_contributed: 1, vote: 'for', scores_paid: 1 }, error: null }));
jest.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc, from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null, error: null }) }) }) }) }) }));
const mockUser = jest.fn();
jest.mock('@/lib/auth/server', () => ({ requireUser: () => mockUser() }));

import { adultServiceDecision, ADULT_SERVICES, adultServiceForPath } from '@/lib/safeguarding/adult-services';
import { donateToCharity } from '@/lib/actions/charity';
import { applyFeeOffset } from '@/lib/actions/fee-offsets';
import { contributeToPot, voteOnProposal } from '@/lib/actions/community-pot';
import { createSponsorship } from '@/lib/actions/sponsor';
import { NAV_GROUPS, LAUNCH_COMMUNITY_LINKS, NETWORK_LINKS, CLUB_HOME_LINKS } from '@/lib/nav/menu';
import { MENU } from '../../expo/lib/menu';

const adultLock = { junior: false, locked: false, reason: null };
const juniorLock = { junior: true, locked: false, reason: null };
const unknownLock = { junior: false, locked: true, reason: 'needs_dob' as const };

beforeEach(() => { rpc.mockClear(); mockLock.mockReset(); mockUser.mockReset(); mockUser.mockResolvedValue({ id: 'u1' }); });

describe('adultServiceDecision (pure)', () => {
  it('allows adults, refuses juniors, fails closed when adulthood cannot be shown', () => {
    expect(adultServiceDecision(adultLock).allowed).toBe(true);
    expect(adultServiceDecision(juniorLock)).toMatchObject({ allowed: false, reason: 'junior' });
    expect(adultServiceDecision({ junior: true, locked: true, reason: 'needs_parent' as const })).toMatchObject({ allowed: false, reason: 'junior' });
    expect(adultServiceDecision(unknownLock)).toMatchObject({ allowed: false, reason: 'age_unknown' });
  });
  it('an adult whose club has marked them adult is not blocked by a missing date of birth', () => {
    expect(adultServiceDecision({ junior: false, locked: false, reason: 'needs_dob' as const }).allowed).toBe(true);
  });
});

describe('Server actions refuse a junior before any money or Scores move', () => {
  const calls: Array<[string, () => Promise<{ success: boolean }>]> = [
    ['donateToCharity', () => donateToCharity('c', 100)],
    ['applyFeeOffset', () => applyFeeOffset('club', 100)],
    ['contributeToPot', () => contributeToPot('club', 100)],
    ['voteOnProposal', () => voteOnProposal('p', 'for')],
    ['createSponsorship', () => createSponsorship('pkg')],
  ];
  it.each(calls)('%s: junior refused, no database call', async (_n, run) => {
    mockLock.mockResolvedValue(juniorLock);
    const r = await run();
    expect(r.success).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it.each(calls)('%s: unknown age refused', async (_n, run) => {
    mockLock.mockResolvedValue(unknownLock);
    expect((await run()).success).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it.each(calls)('%s: a failed age lookup is a refusal', async (_n, run) => {
    mockLock.mockRejectedValue(new Error('db down'));
    expect((await run()).success).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });
  it.each(calls)('%s: an adult still reaches the transaction', async (_n, run) => {
    mockLock.mockResolvedValue(adultLock);
    expect((await run()).success).toBe(true);
    expect(rpc).toHaveBeenCalledTimes(1);
  });
});

describe('Deals API', () => {
  it('refuses a junior with 403 and an unauthenticated caller with 401', async () => {
    jest.resetModules();
    process.env.AWIN_DEALS_ENABLED = 'true';
    const auth = jest.fn();
    jest.doMock('@/lib/supabase/request-auth', () => ({ getRequestAuth: (...a: unknown[]) => auth(...a) }));
    jest.doMock('@/lib/account/lock', () => ({ accountLockFor: (...a: unknown[]) => mockLock(...a) }));
    jest.doMock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
    const route = await import('@/app/api/awin/deals/route');
    const req = { url: 'http://x/api/awin/deals', json: async () => ({}) } as never;
    auth.mockResolvedValue({ user: null });
    expect((await route.GET(req)).status).toBe(401);
    expect((await route.POST(req)).status).toBe(401);
    auth.mockResolvedValue({ user: { id: 'k' } });
    mockLock.mockResolvedValue(juniorLock);
    expect((await route.GET(req)).status).toBe(403);
    expect((await route.POST(req)).status).toBe(403);
    mockLock.mockResolvedValue(adultLock);
    expect((await route.GET(req)).status).toBe(200);
    delete process.env.AWIN_DEALS_ENABLED;
  });
});

describe('Inventory: every service already marked adult-only is accounted for', () => {
  const webAdult = [...NAV_GROUPS.flatMap((g) => g.links), ...LAUNCH_COMMUNITY_LINKS, ...NETWORK_LINKS, ...CLUB_HOME_LINKS].filter((l) => l.adult).map((l) => l.href);
  const appAdult = MENU.flatMap((g) => g.links).filter((l) => l.adult).map((l) => l.route);
  const pillars = fs.readFileSync(path.join(process.cwd(), 'expo/lib/pillars.ts'), 'utf8');
  const pillarAdult = Array.from(pillars.matchAll(/route: '([^']+)'[^}]*adult: true/g)).map((m) => m[1]);
  it('finds adult-designated links on both platforms', () => {
    expect(webAdult.length).toBeGreaterThan(10);
    expect(appAdult.length).toBeGreaterThan(0);
    expect(pillarAdult.length).toBeGreaterThan(0);
  });
  it.each([...new Set([...webAdult, ...appAdult, ...pillarAdult])])('%s is in the registry', (href) => {
    expect(adultServiceForPath(href)).not.toBeNull();
  });
  it('every commercial service is enforced on the server; only non-commercial ones are left pending the owner', () => {
    for (const s of ADULT_SERVICES) {
      if (s.kind === 'commercial' || s.kind === 'club_record') expect(s.enforcement).not.toBe('not_enforced_pending_owner');
      if (s.enforcement !== 'not_enforced_pending_owner') expect(s.where.length).toBeGreaterThan(0);
    }
  });
  it('every page marked server_enforced calls the check', () => {
    for (const id of ['charity', 'fee-offset', 'community-pot', 'sponsor-a-kid', 'finance', 'raffle']) {
      const src = fs.readFileSync(path.join(process.cwd(), `src/app/(dashboard)/${id}/page.tsx`), 'utf8');
      expect(src).toContain('adultServiceAccess');
      expect(src).toContain('AdultServiceNotice');
    }
  });
});

// Admin charity actions: a role check on the server, not only row-level security.
describe('Charity admin actions require a club admin', () => {
  beforeEach(() => { jest.resetModules(); });
  async function load(opts: { user: { id: string } | null; admin: boolean; staff?: boolean }) {
    const writes = jest.fn(async () => ({ data: [], error: null }));
    const q: Record<string, unknown> = {};
    for (const k of ['select', 'eq', 'is', 'in', 'order', 'insert', 'update', 'upsert', 'single']) q[k] = (..._a: unknown[]) => q;
    (q as { then: unknown }).then = (res: (v: unknown) => unknown) => writes().then(res);
    jest.doMock('@/lib/supabase/server', () => ({ createClient: async () => ({ from: () => q, rpc: jest.fn(), auth: { getUser: async () => ({ data: { user: opts.user } }) } }) }));
    jest.doMock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { club_id: 'club1' } }) }) }) }) }) }));
    jest.doMock('@/lib/auth/server', () => ({ requireUser: async () => { if (!opts.user) throw new Error('unauth'); return opts.user; } }));
    jest.doMock('@/lib/auth/admin', () => ({ isClubAdmin: async () => opts.admin, isStaffAdmin: async () => !!opts.staff }));
    jest.doMock('@/lib/safeguarding/adult-services-server', () => ({ adultServiceDeniedAction: async () => null }));
    const mod = await import('@/lib/actions/charity');
    return { mod, writes };
  }
  const run = (m: typeof import('@/lib/actions/charity')) => [
    () => m.adminAddCharity('club1', { name: 'A' }),
    () => m.adminToggleCharity('ch1', false),
    () => m.adminUpdateCharitySettings('club1', { scores_per_pound: 100, is_enabled: true }),
    () => m.adminGetPendingDonations('club1'),
    () => m.adminProcessDonationBatch('club1', 'ch1', 'ref'),
    () => m.adminGetDonationBatches('club1'),
  ];
  it('a club admin reaches the database', async () => {
    const { mod, writes } = await load({ user: { id: 'a' }, admin: true });
    for (const f of run(mod)) await f();
    expect(writes).toHaveBeenCalled();
  });
  it('a non-admin member (including a junior) is refused before any database call', async () => {
    const { mod, writes } = await load({ user: { id: 'm' }, admin: false });
    for (const f of run(mod)) expect(await f()).toMatchObject({ success: false, error: 'Only a club admin can do this.' });
    expect(writes).not.toHaveBeenCalled();
  });
  it('an unauthenticated caller is refused', async () => {
    const { mod, writes } = await load({ user: null, admin: false });
    for (const f of run(mod)) {
      const r = await f().then((v) => v, () => ({ success: false }));
      expect(r.success).toBe(false);
    }
    expect(writes).not.toHaveBeenCalled();
  });
});
