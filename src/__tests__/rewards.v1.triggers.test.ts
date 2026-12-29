/** @jest-environment node */
import { readFileSync } from 'node:fs';

type Row = Record<string, unknown>;

const db: Record<string, Row[]> = {};
const awardV1 = jest.fn();

function table(name: string) {
  const filters: Array<(r: Row) => boolean> = [];
  let inserted: Row[] | null = null;
  let limit = Infinity;
  const run = () => {
    if (inserted) {
      db[name] = (db[name] ?? []).concat(inserted);
      return { data: inserted, error: null };
    }
    return { data: (db[name] ?? []).filter((r) => filters.every((f) => f(r))).slice(0, limit), error: null };
  };
  const q: Record<string, unknown> = {};
  q.select = () => q;
  q.eq = (c: string, v: unknown) => { filters.push((r) => r[c] === v); return q; };
  q.in = (c: string, v: unknown[]) => { filters.push((r) => v.includes(r[c])); return q; };
  q.gte = (c: string, v: unknown) => { filters.push((r) => String(r[c] ?? '') >= String(v)); return q; };
  q.not = (c: string, op: string, v: unknown) => { filters.push((r) => (op === 'is' && v === null ? r[c] != null : r[c] !== v)); return q; };
  q.order = () => q;
  q.limit = (n: number) => { limit = n; return q; };
  q.insert = (rows: Row | Row[]) => { inserted = (Array.isArray(rows) ? rows : [rows]).map((r) => ({ id: 'asg-1', ...r })); return q; };
  q.maybeSingle = async () => ({ data: (run().data as Row[])[0] ?? null, error: null });
  q.then = (res: (v: unknown) => unknown) => res(run());
  return q;
}

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({ from: (t: string) => table(t) }) }));
jest.mock('@/lib/scores/v1', () => {
  const actual = jest.requireActual('@/lib/scores/v1') as typeof import('@/lib/scores/v1');
  return { ...actual, awardV1: (...a: unknown[]) => awardV1(...a) };
});
jest.mock('@/lib/account/lock', () => ({ isLocked: async () => false }));

import { assignWork } from '@/lib/academy/refine';
import { confirmParentFixture, listParentFixtures } from '@/lib/parent/fixtures';
import { SCORES_PER_POUND, scoresToPence, penceToScores } from '@/lib/payments/pricing';
import { SCORES_PER_GBP } from '@/lib/types/scores';

const FIXTURE = '11111111-1111-4111-8111-111111111111';
const CLUB = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';

beforeEach(() => {
  for (const k of Object.keys(db)) delete db[k];
  awardV1.mockReset();
  awardV1.mockResolvedValue({ ok: true, amount: 3 });
});

describe('v1_coach_drill', () => {
  it('pays once when a coach assigns a lesson drill, on web and the phone API', async () => {
    db.user_roles = [{ user_id: 'coach', role: 'coach' }];
    db.club_members = [
      { user_id: 'coach', club_id: CLUB, role: 'coach', is_active: true },
      { user_id: 'p1', club_id: CLUB, role: 'player', is_active: true },
    ];
    const res = await assignWork('coach', { playerId: 'p1', kind: 'lesson', lessonId: 'skills-grip-stance' });
    expect(res).toEqual({ ok: true, count: 1 });
    expect(awardV1).toHaveBeenCalledWith('coach', 'v1_coach_drill', 'drill:skills-grip-stance');
    expect(readFileSync('src/app/api/academy/coach/route.ts', 'utf8')).toContain('assignWork');
    expect(readFileSync('expo/app/academy-coach.tsx', 'utf8')).toContain("action: 'assign', kind: 'lesson'");
  });

  it('does not pay when the lesson cannot be assigned', async () => {
    db.user_roles = [{ user_id: 'coach', role: 'coach' }];
    const res = await assignWork('coach', { playerId: 'p1', kind: 'lesson', lessonId: 'skills-grip-stance' });
    expect(res).toMatchObject({ ok: false, status: 403 });
    expect(awardV1).not.toHaveBeenCalled();
  });
});

describe('v1_parent_checkin and v1_parent_transport', () => {
  const seedParent = () => {
    db.user_roles = [{ user_id: 'parent', role: 'parent' }];
    db.club_members = [];
    db.parent_child_links = [{ parent_id: 'parent', verified_at: '2026-12-01', child_profiles: { club_id: CLUB } }];
    db.fixtures = [{ id: FIXTURE, club_id: CLUB, match_date: '2099-06-01', opponent: 'Town', venue: 'Home' }];
    db.scores_ledger = [];
  };

  it('lists a junior club fixture and pays check-in once for that fixture', async () => {
    seedParent();
    const rows = await listParentFixtures('parent');
    expect(rows).toEqual([expect.objectContaining({ id: FIXTURE, checkedIn: false, transportConfirmed: false })]);
    const paid = await confirmParentFixture('parent', FIXTURE, 'checkin');
    expect(paid).toEqual({ ok: true, action: 'checkin', already: false });
    expect(awardV1).toHaveBeenCalledWith('parent', 'v1_parent_checkin', `parent_checkin:${FIXTURE}`, CLUB);
  });

  it('pays matchday support once for that fixture', async () => {
    seedParent();
    const paid = await confirmParentFixture('parent', FIXTURE, 'transport');
    expect(paid).toEqual({ ok: true, action: 'transport', already: false });
    expect(awardV1).toHaveBeenCalledWith('parent', 'v1_parent_transport', `transport:${FIXTURE}`, CLUB);
  });

  it('treats a repeat as already confirmed and pays nothing more', async () => {
    seedParent();
    awardV1.mockResolvedValue({ ok: false, error: 'already_awarded' });
    expect(await confirmParentFixture('parent', FIXTURE, 'checkin')).toEqual({ ok: true, action: 'checkin', already: true });
  });

  it('refuses a player, a Club Admin only account, and a fixture outside the junior club', async () => {
    seedParent();
    db.user_roles = [{ user_id: 'player', role: 'player' }];
    expect(await confirmParentFixture('player', FIXTURE, 'checkin')).toMatchObject({ ok: false, status: 403 });
    db.user_roles = [{ user_id: 'admin', role: 'club_admin' }];
    expect(await confirmParentFixture('admin', FIXTURE, 'transport')).toMatchObject({ ok: false, status: 403 });
    db.user_roles = [{ user_id: 'parent', role: 'parent' }];
    db.fixtures = [{ id: FIXTURE, club_id: OTHER, match_date: '2099-06-01', opponent: 'Town', venue: 'Away' }];
    expect(await confirmParentFixture('parent', FIXTURE, 'checkin')).toMatchObject({ ok: false, status: 404 });
    expect(awardV1).not.toHaveBeenCalled();
  });

  it('shows the same calendar actions on the website the phone opens', () => {
    const page = readFileSync('src/app/(dashboard)/parent/calendar/page.tsx', 'utf8');
    const ui = readFileSync('src/components/parent/ParentFixtureActions.tsx', 'utf8');
    expect(page).toContain('ParentFixtureActions');
    expect(ui).toContain('Check in');
    expect(ui).toContain('Confirm matchday support');
    expect(readFileSync('expo/app/(tabs)/children.tsx', 'utf8')).toContain('/parent/calendar');
    expect(readFileSync('src/app/api/parent/fixtures/route.ts', 'utf8')).toContain('confirmParentFixture');
  });
});

describe('checkout rate', () => {
  it('uses 100 Scores to the pound, matching the wallet rate', () => {
    expect(SCORES_PER_POUND).toBe(100);
    expect(SCORES_PER_POUND).toBe(SCORES_PER_GBP);
    expect(scoresToPence(100)).toBe(100);
    expect(penceToScores(100)).toBe(100);
    expect(scoresToPence(500)).toBe(500);
  });
});
