/** @jest-environment node */
jest.mock('server-only', () => ({}), { virtual: true });
const upserts: Array<{ table: string; row: Record<string, unknown> }> = [];
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (table: string) => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }),
      upsert: async (row: Record<string, unknown>) => { upserts.push({ table, row }); return { error: null }; },
    }),
  }),
}));

import { SCENARIOS } from '@/lib/net-lab/contest/scenarios';
import { createContestSession, createSchema, finishContestSession, recordBall, rowsToScored } from '@/lib/net-lab/contest/server';
import { presetField } from '@/lib/net-lab/contest/presets';

type Rows = Record<string, Array<Record<string, unknown>>>;
/** A tiny stand-in for the Supabase client: enough to see what the server reads and writes. */
function fakeDb(tables: Rows, opts: { claim?: boolean } = {}) {
  const writes: Array<{ table: string; op: string; row: unknown }> = [];
  const from = (table: string) => {
    let filtered = tables[table] ?? [];
    const q: Record<string, unknown> = {
      select: () => q,
      eq: (c: string, v: unknown) => { filtered = filtered.filter((r) => r[c] === v); return q; },
      neq: (c: string, v: unknown) => { filtered = filtered.filter((r) => r[c] !== v); return q; },
      order: () => q,
      maybeSingle: async () => ({ data: filtered[0] ?? null }),
      single: async () => ({ data: filtered[0] ?? null, error: null }),
      then: (res: (v: unknown) => unknown) => res({ data: filtered, error: null }),
      insert: (row: unknown) => { writes.push({ table, op: 'insert', row }); return { select: () => ({ single: async () => ({ data: { id: 's1' }, error: null }) }), then: (res: (v: unknown) => unknown) => res({ error: null }) }; },
      upsert: async (row: unknown) => { writes.push({ table, op: 'upsert', row }); return { error: null }; },
      update: (row: unknown) => { writes.push({ table, op: 'update', row }); return { eq: () => ({ neq: () => ({ select: async () => ({ data: opts.claim === false ? [] : [{ id: 's1' }], error: null }) }) }) }; },
      delete: () => ({ eq: async () => ({}) }),
    };
    return q;
  };
  return { db: { from } as never, writes };
}

const ME = '11111111-1111-4111-8111-111111111111';
const THEM = '22222222-2222-4222-8222-222222222222';
const field = SCENARIOS.find((s) => s.id === 'four')!.field;
const story = (id: string) => SCENARIOS.find((s) => s.id === id)!.input;
const base = (): Rows => ({
  netlab_sessions: [{ id: 's1', created_by: ME, bowler_id: ME, batter_id: THEM, status: 'live', total_balls: 6 }],
  netlab_fields: [{ session_id: 's1', fielders: field.fielders, boundary_m: 65 }],
});

describe('contest server', () => {
  it('makes the call itself: the outcome comes from the engine, not from the client', async () => {
    const { db, writes } = fakeDb(base());
    const res = await recordBall(db, ME, 's1', { ballIndex: 0, story: story('four'), source: 'manual', accepted: true, replays: 0 });
    expect(res.ok && res.data.outcome).toBe('4');
    const row = writes.find((w) => w.table === 'netlab_balls')!.row as Record<string, unknown>;
    expect(row.outcome).toBe('4');
    expect(row.total_runs).toBe(4);
    expect(JSON.stringify(row)).not.toMatch(/clip|video|frameData/i);
  });

  it('stores no-ball + 4 as 5 runs with both flags', async () => {
    const { db, writes } = fakeDb(base());
    await recordBall(db, ME, 's1', { ballIndex: 1, story: story('no-ball-4'), source: 'manual', accepted: true, replays: 0 });
    const row = writes.find((w) => w.table === 'netlab_balls')!.row as Record<string, unknown>;
    expect(row).toMatchObject({ outcome: 'no-ball', extras_no_ball: true, runs_off_bat: 4, total_runs: 5, wicket: null });
  });

  it('only the phone that runs the session may add balls', async () => {
    const { db } = fakeDb(base());
    const res = await recordBall(db, THEM, 's1', { ballIndex: 0, story: story('four'), source: 'manual', accepted: true, replays: 0 });
    expect(res).toMatchObject({ ok: false, status: 403 });
  });

  it('refuses a body that is not a ball story and a ball with inputs still missing', async () => {
    const { db } = fakeDb(base());
    expect(await recordBall(db, ME, 's1', { ballIndex: 0, story: 'x', source: 'manual', accepted: true, replays: 0 })).toMatchObject({ ok: false, status: 422 });
    const partial = await recordBall(db, ME, 's1', { ballIndex: 0, story: { delivery: story('four').delivery }, source: 'tracker', accepted: true, replays: 0 });
    expect(partial).toMatchObject({ ok: false, status: 422 });
  });

  it('a finished session takes no more balls', async () => {
    const rows = base();
    rows.netlab_sessions[0].status = 'done';
    const { db } = fakeDb(rows);
    expect(await recordBall(db, ME, 's1', { ballIndex: 0, story: story('four'), source: 'manual', accepted: true, replays: 0 })).toMatchObject({ ok: false, status: 409 });
  });

  it('will not finish with balls still to bowl', async () => {
    const rows = base();
    rows.netlab_balls = [{ session_id: 's1', ball_index: 0, outcome: 'dot', extras_no_ball: false, extras_wide: false, runs_off_bat: 0, total_runs: 0, wicket: null }];
    const { db } = fakeDb(rows);
    expect(await finishContestSession(db, ME, 's1')).toMatchObject({ ok: false, status: 409 });
  });

  it('finishes once: result saved and points go to both profiles', async () => {
    upserts.length = 0;
    const rows = base();
    rows.netlab_balls = Array.from({ length: 6 }, (_, i) => ({ session_id: 's1', ball_index: i, outcome: i === 2 ? 'bowled' : 'dot', extras_no_ball: false, extras_wide: false, runs_off_bat: 0, total_runs: 0, wicket: i === 2 ? 'bowled' : null }));
    const { db, writes } = fakeDb(rows);
    const res = await finishContestSession(db, ME, 's1');
    expect(res.ok && (res.data as { winner: string }).winner).toBe('bowler');
    const claim = writes.find((w) => w.table === 'netlab_sessions' && w.op === 'update')!.row as Record<string, unknown>;
    expect(claim).toMatchObject({ status: 'done', points_awarded: true });
    expect(upserts.map((u) => u.row.user_id).sort()).toEqual([ME, THEM].sort());
    const bowler = upserts.find((u) => u.row.user_id === ME)!.row;
    expect(bowler).toMatchObject({ sessions_bowled: 1, sessions_batted: 0 });
    expect(Number(bowler.bowling_points)).toBeGreaterThan(0);
  });

  it('start validates the field: nine fielders, a keeper and a bowler', () => {
    const good = { opponentId: THEM, role: 'bowler', totalBalls: 6, field: { preset: 'balanced', fielders: presetField('balanced').fielders, boundaryM: 65 } };
    expect(createSchema.safeParse(good).success).toBe(true);
    expect(createSchema.safeParse({ ...good, totalBalls: 7 }).success).toBe(false);
    expect(createSchema.safeParse({ ...good, field: { ...good.field, fielders: good.field.fielders.slice(1) } }).success).toBe(false);
    expect(createSchema.safeParse({ ...good, field: { ...good.field, fielders: good.field.fielders.map((f) => ({ ...f, role: 'fielder' })) } }).success).toBe(false);
  });

  it('cannot start a session against yourself, and the creator is a player', async () => {
    const adults = {
      profiles: [
        { id: ME, date_of_birth: '1990-01-01', age_years: null },
        { id: THEM, date_of_birth: '1991-02-02', age_years: null },
      ],
      club_members: [],
    };
    const { db, writes } = fakeDb(adults);
    const good = createSchema.parse({ opponentId: ME, role: 'bowler', totalBalls: 6, field: { preset: 'balanced', fielders: presetField('balanced').fielders } });
    expect(await createContestSession(db, ME, good)).toMatchObject({ ok: false });
    const other = createSchema.parse({ opponentId: THEM, role: 'batter', totalBalls: 12, field: { preset: 'balanced', fielders: presetField('balanced').fielders } });
    await createContestSession(db, ME, other);
    const s = writes.find((w) => w.table === 'netlab_sessions')!.row as Record<string, unknown>;
    expect(s).toMatchObject({ bowler_id: THEM, batter_id: ME, created_by: ME, total_balls: 12 });
  });

  it('refuses a missing profile and a junior named by an adult, and still starts two adults', async () => {
    const field = { preset: 'balanced' as const, fielders: presetField('balanced').fielders, boundaryM: 65 };
    const missing = fakeDb({ profiles: [{ id: ME, date_of_birth: '1990-01-01', age_years: null }], club_members: [] });
    expect(await createContestSession(missing.db, ME, createSchema.parse({ opponentId: THEM, role: 'bowler', totalBalls: 6, field }))).toMatchObject({ ok: false, status: 404 });
    expect(missing.writes.some((w) => w.table === 'netlab_sessions')).toBe(false);

    const junior = fakeDb({
      profiles: [
        { id: ME, date_of_birth: '1990-01-01', age_years: null },
        { id: THEM, date_of_birth: '2014-03-03', age_years: null },
      ],
      club_members: [{ user_id: THEM, is_junior: false, is_active: true }],
    });
    expect(await createContestSession(junior.db, ME, createSchema.parse({ opponentId: THEM, role: 'bowler', totalBalls: 6, field }))).toMatchObject({ ok: false, status: 403 });
    expect(junior.writes.some((w) => w.table === 'netlab_sessions')).toBe(false);
  });

  it('a second finish does not award points again', async () => {
    upserts.length = 0;
    const rows = base();
    rows.netlab_balls = Array.from({ length: 6 }, (_, i) => ({ session_id: 's1', ball_index: i, outcome: 'dot', extras_no_ball: false, extras_wide: false, runs_off_bat: 0, total_runs: 0, wicket: null }));
    const { db } = fakeDb(rows, { claim: false });
    const res = await finishContestSession(db, ME, 's1');
    expect(res.ok).toBe(true);
    expect(upserts).toEqual([]);
  });

  it('rowsToScored drops rows with an outcome the engine does not know', () => {
    expect(rowsToScored([{ ball_index: 0, outcome: 'nonsense', extras_no_ball: false, extras_wide: false, runs_off_bat: 0, total_runs: 0, wicket: null }])).toEqual([]);
  });
});
