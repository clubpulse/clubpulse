/** @jest-environment node */
jest.mock('server-only', () => ({}), { virtual: true });
import { loadOverview, shortName } from '@/lib/net-lab/contest/overview';
import { SCENARIOS } from '@/lib/net-lab/contest/scenarios';
import { decide } from '@/lib/net-lab/contest/engine';

const ME = '11111111-1111-4111-8111-111111111111';
const THEM = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';
type Row = Record<string, unknown>;

/** Stand-in for the caller's Supabase client: it applies eq / in / or filters the way the query asks, so the test sees what the code asks for. */
function fakeDb(tables: Record<string, Row[]>) {
  const asked: Array<{ table: string; filters: string[] }> = [];
  const from = (table: string) => {
    let rows = tables[table] ?? [];
    const filters: string[] = [];
    asked.push({ table, filters });
    const q: Record<string, unknown> = {
      select: () => q, order: () => q, limit: () => q,
      eq: (c: string, v: unknown) => { filters.push(`${c}=${v}`); rows = rows.filter((r) => r[c] === v); return q; },
      in: (c: string, vs: unknown[]) => { filters.push(`${c} in`); rows = rows.filter((r) => vs.includes(r[c])); return q; },
      or: (expr: string) => { filters.push(expr); return q; },
      then: (res: (v: unknown) => unknown) => res({ data: rows, error: null }),
    };
    return q;
  };
  return { db: { from } as never, asked };
}
const scenario = (id: string) => SCENARIOS.find((s) => s.id === id)!;
const ball = (session: string, i: number, id: string) => {
  const s = scenario(id), c = decide(s.input, s.field, s.format);
  return { session_id: session, ball_index: i, outcome: c.outcome, runs_off_bat: c.runsOffBat, total_runs: c.totalRuns, wicket: c.wicket, evidence: { bounce: c.evidence.bounce }, inputs: s.input };
};
const names = async (ids: string[]) => Object.fromEntries(ids.map((i) => [i, 'Sam K.']));

describe('overview (Home and Profiles)', () => {
  it('is null with no finished sessions, so the screens show their empty state', async () => {
    const { db } = fakeDb({ netlab_sessions: [] });
    expect(await loadOverview(db, ME, names)).toBeNull();
  });

  it('asks only for done sessions this player is in, and drops any row that is not theirs', async () => {
    const { db, asked } = fakeDb({
      netlab_sessions: [
        { id: 's1', status: 'done', bowler_id: ME, batter_id: THEM, total_balls: 6, result: { winner: 'bowler' }, created_at: '2026-12-01' },
        { id: 's2', status: 'done', bowler_id: THEM, batter_id: OTHER, total_balls: 6, result: { winner: 'batter' }, created_at: '2026-12-02' }, // someone else's, as if RLS failed
      ],
      netlab_balls: [ball('s1', 0, 'dot-left'), ball('s1', 1, 'bowled'), ball('s2', 0, 'four')],
      netlab_fields: [],
    });
    const out = await loadOverview(db, ME, names);
    expect(asked[0].filters).toEqual(expect.arrayContaining(['status=done', `bowler_id.eq.${ME},batter_id.eq.${ME}`]));
    expect(out!.recent.map((r) => r.id)).toEqual(['s1']);
    expect(out!.headToHead).toEqual([{ opponent: 'Sam K.', record: '1 to 0' }]);
  });

  it('works out bowler stats, pitch map, best spells and recent results from the stored balls', async () => {
    const { db } = fakeDb({
      netlab_sessions: [{ id: 's1', status: 'done', bowler_id: ME, batter_id: THEM, total_balls: 6, result: { winner: 'bowler' }, created_at: '2026-12-01' }],
      netlab_balls: [ball('s1', 0, 'dot-left'), ball('s1', 1, 'bowled')],
      netlab_fields: [],
    });
    const out = (await loadOverview(db, ME, names))!;
    const stat = (l: string) => out.bowler.stats.find((s) => s.label === l)?.value;
    expect(stat('Wickets')).toBe('1'); expect(stat('Dot %')).toBe('50%'); expect(stat('Economy')).toBe('0.0'); expect(stat('Avg pace')).toBe('130 km/h');
    expect(out.bowler.pitched).toHaveLength(2);
    expect(out.bowler.best[0].title).toBe('v Sam K.');
    expect(out.batter.stats).toEqual([]); // never batted: empty, not zeros
    expect(out.recent[0]).toMatchObject({ won: true, detail: '0/1 · 2 balls' });
  });

  it('rebuilds the batter wagon wheel from the stored inputs and field', async () => {
    const s = scenario('four');
    const { db } = fakeDb({
      netlab_sessions: [{ id: 's1', status: 'done', bowler_id: THEM, batter_id: ME, total_balls: 6, result: { winner: 'batter' }, created_at: '2026-12-01' }],
      netlab_balls: [ball('s1', 0, 'four')],
      netlab_fields: [{ session_id: 's1', fielders: s.field.fielders, boundary_m: 65 }],
    });
    const out = (await loadOverview(db, ME, names))!;
    expect(out.batter.shots).toHaveLength(1);
    expect(out.batter.shots[0].runs).toBe(4);
    expect(out.batter.stats.find((x) => x.label === 'Boundaries')?.value).toBe('1');
  });

  it('shows an opponent as first name and last initial', () => {
    expect(shortName('Dev Patel')).toBe('Dev P.'); expect(shortName('Dev')).toBe('Dev'); expect(shortName(null)).toBe('Player');
  });
});
