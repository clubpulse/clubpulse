/** @jest-environment node */
import { readFileSync } from 'node:fs';

type Row = Record<string, unknown>;

const db: Record<string, Row[]> = {};
const rpcCalls: Array<[string, Row]> = [];
let ids = 0;
const links = new Set<string>();

function table(name: string) {
  const filters: Array<(r: Row) => boolean> = [];
  let inserted: Row[] | null = null;
  let patch: Row | null = null;
  let limit = Infinity;
  const run = () => {
    if (inserted) {
      if (name === 'parent_fixture_support') {
        const dupe = inserted.some((n) => (db[name] ?? []).some((r) => r.parent_id === n.parent_id && r.fixture_id === n.fixture_id && r.kind === n.kind));
        if (dupe) return { data: null, error: { code: '23505', message: 'duplicate' } };
      }
      db[name] = (db[name] ?? []).concat(inserted);
      return { data: inserted, error: null };
    }
    const rows = (db[name] ?? []).filter((r) => filters.every((f) => f(r)));
    if (patch) { rows.forEach((r) => Object.assign(r, patch)); return { data: rows, error: null }; }
    return { data: rows.slice(0, limit), error: null };
  };
  const q: Record<string, unknown> = {};
  q.select = () => q;
  q.eq = (c: string, v: unknown) => { filters.push((r) => r[c] === v); return q; };
  q.in = (c: string, v: unknown[]) => { filters.push((r) => v.includes(r[c])); return q; };
  q.not = (c: string, _op: string, v: unknown) => { filters.push((r) => (r[c] ?? null) !== v); return q; };
  q.gte = (c: string, v: unknown) => { filters.push((r) => String(r[c] ?? '') >= String(v)); return q; };
  q.order = () => q;
  q.limit = (n: number) => { limit = n; return q; };
  q.insert = (rows: Row | Row[]) => {
    inserted = (Array.isArray(rows) ? rows : [rows]).map((r) => ({ id: `id-${++ids}`, created_at: '2026-12-27T09:00:00Z', ...r }));
    return q;
  };
  q.update = (p: Row) => { patch = p; return q; };
  q.maybeSingle = async () => ({ data: ((run().data as Row[]) ?? [])[0] ?? null, error: (run() as { error: unknown }).error ?? null });
  q.then = (res: (v: unknown) => unknown) => res(run());
  return q;
}

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (t: string) => table(t),
    rpc: async (name: string, args: Row) => {
      rpcCalls.push([name, args]);
      if (name === 'is_linked_coach') return { data: links.has(`${args.p_coach}:${args.p_player}`), error: null };
      if (name === 'award_v1_scores') return { data: { ok: true, amount: 3 }, error: null };
      return { data: null, error: null };
    },
  }),
}));
jest.mock('@/lib/account/lock', () => ({ isLocked: async () => false }));
jest.mock('@/lib/scores/context', () => ({ getPrimaryClubId: async () => 'club-1' }));
jest.mock('@/lib/academy/content', () => ({
  LESSONS: [], TRACKS: [],
  getLesson: (id: string) => (id === 'skills-grip-stance' ? { id, title: 'Grip, stance and backlift' } : undefined),
}));
jest.mock('@/lib/academy/player-access', () => ({ playerAllowed: async () => true }));

import { assignWork } from '@/lib/academy/refine';
import { confirmParentFixture, listParentFixtures } from '@/lib/parent/fixtures';
import { SCORES_PER_GBP } from '@/lib/types/scores';

const read = (p: string) => readFileSync(p, 'utf8');
const FIXTURE = '11111111-1111-4111-8111-111111111111';
const CHILD = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  for (const k of Object.keys(db)) delete db[k];
  rpcCalls.length = 0; ids = 0; links.clear();
  db.user_roles = [{ user_id: 'coach', role: 'coach' }, { user_id: 'parent', role: 'parent' }, { user_id: 'admin', role: 'club_admin' }];
  db.club_members = [];
  db.academy_squads = [];
  db.academy_squad_members = [];
  db.academy_plans = [{ user_id: 'coach', plan: { summary: 'Week', days: [] }, focus: 'Front arm', created_at: '2026-12-27T09:00:00Z' }];
  db.parent_child_links = [{ parent_id: 'parent', child_id: CHILD, verified_at: '2026-12-01T00:00:00Z', child_profiles: { club_id: 'club-1' } }];
  db.fixtures = [{ id: FIXTURE, club_id: 'club-1', match_date: '2099-06-01', opponent: 'Town', venue: 'Home' }];
  db.parent_fixture_support = [];
});

describe('canonical Scores rate', () => {
  it('is 500 Scores to the pound', () => {
    expect(SCORES_PER_GBP).toBe(500);
  });
});

describe('v1_coach_drill', () => {
  it('pays once when a coach assigns a lesson, keyed to the assignment', async () => {
    const res = await assignWork('coach', { playerId: 'p1', kind: 'lesson', lessonId: 'skills-grip-stance' });
    expect(res).toEqual({ ok: true, count: 1 });
    const award = rpcCalls.find(([n, a]) => n === 'award_v1_scores' && a.p_source === 'v1_coach_drill');
    expect(award?.[1]).toMatchObject({ p_user_id: 'coach', p_source: 'v1_coach_drill' });
    expect(String(award?.[1].p_reference)).toMatch(/^drill:/);
  });

  it('pays once when a coach sends a practice plan', async () => {
    const res = await assignWork('coach', { playerId: 'p1', kind: 'plan' });
    expect(res).toEqual({ ok: true, count: 1 });
    expect(rpcCalls.some(([n, a]) => n === 'award_v1_scores' && a.p_source === 'v1_coach_drill')).toBe(true);
  });

  it('does not pay a Club Admin-only account', async () => {
    db.user_roles = [{ user_id: 'admin', role: 'club_admin' }];
    await assignWork('admin', { playerId: 'p1', kind: 'lesson', lessonId: 'skills-grip-stance' });
    expect(rpcCalls.filter(([n]) => n === 'award_v1_scores')).toHaveLength(0);
  });
});

describe('v1_parent_checkin and v1_parent_transport', () => {
  it('lists upcoming fixtures for a verified junior and starts with both flags off', async () => {
    const rows = await listParentFixtures('parent');
    expect(rows).toEqual([expect.objectContaining({ id: FIXTURE, opponent: 'Town', checkedIn: false, transport: false })]);
  });

  it('saves a fixture check-in and pays v1_parent_checkin once for that fixture', async () => {
    const first = await confirmParentFixture('parent', FIXTURE, 'checkin');
    expect(first).toMatchObject({ ok: true, kind: 'checkin', already: false });
    expect(db.parent_fixture_support).toEqual([expect.objectContaining({ parent_id: 'parent', fixture_id: FIXTURE, kind: 'checkin' })]);
    expect(rpcCalls.find(([n, a]) => n === 'award_v1_scores' && a.p_source === 'v1_parent_checkin')?.[1]).toMatchObject({
      p_user_id: 'parent', p_reference: `parent_checkin:${FIXTURE}`, p_club_id: 'club-1',
    });
    const again = await confirmParentFixture('parent', FIXTURE, 'checkin');
    expect(again).toMatchObject({ ok: true, already: true });
    expect(db.parent_fixture_support).toHaveLength(1);
  });

  it('saves matchday support and pays v1_parent_transport once for that fixture', async () => {
    const first = await confirmParentFixture('parent', FIXTURE, 'transport');
    expect(first).toMatchObject({ ok: true, kind: 'transport', already: false });
    expect(rpcCalls.find(([n, a]) => n === 'award_v1_scores' && a.p_source === 'v1_parent_transport')?.[1]).toMatchObject({
      p_user_id: 'parent', p_reference: `transport:${FIXTURE}`,
    });
  });

  it('refuses a player, a Club Admin-only account, and a fixture outside the junior club', async () => {
    db.user_roles = [{ user_id: 'player', role: 'player' }];
    expect(await confirmParentFixture('player', FIXTURE, 'checkin')).toMatchObject({ ok: false, status: 403 });
    db.user_roles = [{ user_id: 'admin', role: 'club_admin' }];
    expect(await confirmParentFixture('admin', FIXTURE, 'transport')).toMatchObject({ ok: false, status: 403 });
    db.user_roles = [{ user_id: 'parent', role: 'parent' }];
    db.fixtures = [{ id: FIXTURE, club_id: 'other-club', match_date: '2099-06-01', opponent: 'Town', venue: 'Home' }];
    expect(await confirmParentFixture('parent', FIXTURE, 'checkin')).toMatchObject({ ok: false, status: 404 });
    expect(rpcCalls.filter(([n]) => n === 'award_v1_scores')).toHaveLength(0);
  });
});

describe('wired routes and screens stay in step', () => {
  it('hooks drill sharing on the coach desk actions, web and phone', () => {
    expect(read('src/lib/academy/refine.ts')).toContain("awardV1(coachId, 'v1_coach_drill'");
    expect(read('src/lib/academy/plan-verify.ts')).toContain("awardV1(coachId, 'v1_coach_drill'");
    expect(read('src/lib/academy/iq-service.ts')).toContain("awardV1(coachId, 'v1_coach_drill'");
    expect(read('src/app/api/academy/coach/route.ts')).toContain("action === 'assign'");
    expect(read('expo/app/academy-coach.tsx')).toContain("action: 'assign'");
  });

  it('puts parent check-in and matchday support on the calendar, web and phone', () => {
    const web = read('src/app/(dashboard)/parent/calendar/page.tsx') + read('src/components/parent/ParentFixtureCard.tsx');
    const phone = read('expo/app/(tabs)/children.tsx');
    expect(web).toContain('Check in');
    expect(web).toContain('Confirm matchday support');
    expect(web).toContain('/api/parent/fixtures');
    expect(phone).toContain('/parent/calendar');
    expect(read('src/app/api/parent/fixtures/route.ts')).toContain('confirmParentFixture');
    expect(read('supabase/migrations/20261227000004_parent_fixture_support.sql')).toContain('CREATE TABLE IF NOT EXISTS parent_fixture_support');
    expect(read('supabase/migrations/20261227000004_parent_fixture_support.sql')).not.toContain('setoryyizfqdfdpswpwl');
  });

  it('uses no emoji on the new parent calendar actions', () => {
    const src = read('src/components/parent/ParentFixtureCard.tsx') + read('src/app/(dashboard)/parent/calendar/page.tsx');
    expect(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\u2B50\u2713\u2714\u2605]/u.test(src)).toBe(false);
  });
});
