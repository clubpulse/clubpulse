/** @jest-environment node */
// analyseBall asks the tracker for body motion, and hands it back, only for the allow-listed people while both switches are on.
import type { BallShotTracker, TrackerReading } from '@/lib/net-lab/tracker';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({
  accountLockFor: async () => ({ locked: false }), LOCK_MESSAGES: { needs_parent: 'x' }, LOCKED_ACTION_ERROR: 'x', underEighteenLockEnabled: () => false,
}));

import { analyseBall } from '@/lib/net-lab/service';

const T = 12;
const body = { fps: 30, globalOrient: Array.from({ length: T }, () => [0, 0, 0]), bodyPose: Array.from({ length: T }, () => new Array(63).fill(0)), transl: Array.from({ length: T }, () => [0, 1, 0]), impactFrame: 5, releaseFrame: 1, source: 'gvhmr' as const, bat: null, grip: null };
const ballRow = { id: 'b1', session_id: 's1', ball_index: 0, analysis_state: 'pending', ball_speed_kph: null, shot_speed_kph: null, line: null, length: null, projected_runs: null, runs: null, is_wicket: false, wagon_deg: null, tracker_note: null, uploaded_at: '2026-12-16T10:00:00.000Z', storage_path: 'u/s1/b1.mp4' };
const sessionRow = { id: 's1', over_choice: 6, handedness: 'RHB', camera_end: 'bowler', started_at: new Date().toISOString(), ends_at: null };

/** a database that answers every query with the one row the service is after */
function fakeDb() {
  const chain = (row: unknown): Record<string, unknown> => {
    const c: Record<string, unknown> = {};
    for (const k of ['select', 'eq', 'order', 'update']) c[k] = () => c;
    c.maybeSingle = async () => ({ data: row, error: null });
    c.single = async () => ({ data: row, error: null });
    return c;
  };
  return {
    from: (t: string) => chain(t === 'net_lab_sessions' ? sessionRow : ballRow),
    storage: { from: () => ({ list: async () => ({ data: [{ name: 'b1.mp4', metadata: { size: 1000 } }], error: null }), createSignedUrl: async () => ({ data: { signedUrl: 'https://signed.test/x' } }) }) },
  } as never;
}

const reading = (withBody: boolean): TrackerReading => ({ state: 'ready', ballSpeedKph: 100, shotSpeedKph: null, line: null, length: null, projectedRuns: null, wagonDeg: null, note: null, body: withBody ? body : null });
const env = process.env;
afterEach(() => { process.env = env; });

async function run(userId: string, flags: Record<string, string>) {
  process.env = { ...env, ...flags };
  const seen: Array<{ wantBody?: boolean }> = [];
  const tracker: BallShotTracker = { read: async (job) => { seen.push(job); return reading(true); } };
  const out = await analyseBall(fakeDb(), userId, 'b1', tracker);
  return { out, asked: seen[0]?.wantBody === true };
}

describe('analyseBall and GVHMR body motion', () => {
  const on = { NEXT_PUBLIC_NETLAB_CONTEST_ENABLED: 'true', NETLAB_GVHMR_ENABLED: 'true', NETLAB_GVHMR_USER_IDS: 'ishwar-id,hari-id' };
  it('asks for and returns the body for a listed person', async () => {
    const { out, asked } = await run('hari-id', on);
    expect(asked).toBe(true);
    expect(out.ok && out.data.body?.fps).toBe(30);
  });
  it('never asks for or returns it for anyone else, even if the tracker sends one', async () => {
    const { out, asked } = await run('someone-else', on);
    expect(asked).toBe(false);
    expect(out.ok && 'body' in out.data).toBe(false);
  });
  it('never asks for or returns it when the switch is off', async () => {
    const { out, asked } = await run('ishwar-id', { ...on, NETLAB_GVHMR_ENABLED: 'false' });
    expect(asked).toBe(false);
    expect(out.ok && 'body' in out.data).toBe(false);
  });
});
