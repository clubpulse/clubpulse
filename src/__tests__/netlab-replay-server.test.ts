// The replay loader: who may open a ball's clip. The junior rule is the same one the coach chat uses (club marking or date of birth).
jest.mock('server-only', () => ({}));
const stored = { downloads: [] as string[], doc: null as unknown };
const state = { junior: false, dbs: [] as Array<{ status: string; expiry_date: string | null }>, booked: true, locked: null as unknown };
jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: (table: string) => {
      const q: Record<string, unknown> = {};
      const rowsFor = (): unknown[] => table === 'net_lab_balls' ? [{ id: BALL, user_id: OWNER, session_id: 's1', ball_index: 2, storage_path: 'u/c.mp4', uploaded_at: '2026-12-01' }]
        : table === 'coaching_bookings' ? (state.booked ? [{ id: 'b1' }] : [])
        : table === 'dbs_checks' ? state.dbs
        : table === 'net_lab_sessions' ? [{ handedness: 'RHB', camera_end: 'bowler' }] : [];
      for (const k of ['select', 'eq', 'neq', 'limit']) q[k] = () => q;
      q.maybeSingle = async () => ({ data: rowsFor()[0] ?? null });
      q.then = (r: (v: unknown) => unknown) => Promise.resolve({ data: rowsFor() }).then(r);
      return q;
    },
    storage: { from: () => ({
      createSignedUrl: async () => ({ data: { signedUrl: 'https://signed.example/clip' }, error: null }),
      download: async (path: string) => { stored.downloads.push(path); return stored.doc ? { data: new Blob([JSON.stringify(stored.doc)]), error: null } : { data: null, error: { message: 'not found' } }; },
    }) },
  }),
}));
jest.mock('@/lib/account/lock', () => ({ ...jest.requireActual('@/lib/account/lock'), accountLockFor: async () => ({ locked: false, reason: null, junior: state.junior, message: null }) }));
jest.mock('@/lib/net-lab/service', () => ({ netLabGate: async () => state.locked }));

import { loadReplay } from '@/lib/net-lab/replay/server';
import { lockStatus } from '@/lib/account/lock';

const BALL = '3f2b8c1e-5a4d-4e6f-9b7a-1c2d3e4f5a6b';
const OWNER = 'owner-1';
const COACH = 'coach-1';
const future = '2099-01-01';

beforeEach(() => { state.junior = false; state.dbs = []; state.booked = true; state.locked = null; stored.downloads = []; stored.doc = null; });

describe('loadReplay', () => {
  it('lets the owner in', async () => { const r = await loadReplay(OWNER, BALL); expect(r.ok && r.data.as).toBe('owner'); });
  it('refuses a coach with no booking, as not found', async () => { state.booked = false; const r = await loadReplay(COACH, BALL); expect(!r.ok && r.status).toBe(404); });
  it('lets a linked coach see an adult without a DBS check', async () => { const r = await loadReplay(COACH, BALL); expect(r.ok && r.data.as).toBe('coach'); });
  it('needs a full DBS check for a junior', async () => {
    state.junior = true;
    const no = await loadReplay(COACH, BALL); expect(!no.ok && no.status).toBe(403);
    state.dbs = [{ status: 'valid', expiry_date: future }];
    const yes = await loadReplay(COACH, BALL); expect(yes.ok).toBe(true);
  });
  it('treats a player under 18 by date of birth as a junior even when the club has not marked them', async () => {
    const today = new Date('2026-12-16T12:00:00Z');
    const lock = lockStatus({ dob: '2010-05-01', clubJunior: false, clubAdult: false, hasVerifiedParent: true, guardianConfirmed: false, latestParentDecision: 'granted' } as never, today);
    expect(lock.junior).toBe(true);
    state.junior = lock.junior; // what accountLockFor reports for that player
    const r = await loadReplay(COACH, BALL);
    expect(!r.ok && r.status).toBe(403);
  });
  it('keeps the consent lock for everyone', async () => { state.locked = { error: 'locked' }; const r = await loadReplay(OWNER, BALL); expect(!r.ok && r.status).toBe(403); });
  it('turns away a bad id', async () => { const r = await loadReplay(OWNER, 'nope'); expect(!r.ok && r.status).toBe(404); });
});

const POSE = { version: 1, models: {}, fps: 30, sourceFps: 30, width: 1920, height: 1080, frames: [{ i: 0, t: 0, kp: Array.from({ length: 17 }, () => [0.5, 0.5, 0.9]) }] };

describe('loadReplay and the stored keypoints', () => {
  it('gives the owner the keypoints stored for this ball', async () => {
    stored.doc = POSE;
    const r = await loadReplay(OWNER, BALL);
    expect(r.ok && r.data.pose?.frames).toHaveLength(1);
    expect(stored.downloads).toEqual(['u/c.mp4.json']);  // in the private pose bucket, not the clips bucket
  });
  it('gives a linked coach the same, by the same rule as the clip', async () => {
    stored.doc = POSE;
    const r = await loadReplay(COACH, BALL);
    expect(r.ok && r.data.pose).not.toBeNull();
  });
  it('has no body, and still replays, when none was stored or it cannot be read', async () => {
    const none = await loadReplay(OWNER, BALL);
    expect(none.ok && none.data.pose).toBeNull();
    expect(none.ok && none.data.poseRecord.state).toBe('none');
    stored.doc = { nonsense: true };
    const bad = await loadReplay(OWNER, BALL);
    expect(bad.ok && bad.data.pose).toBeNull();
  });
  it('says the body is being read while a fresh job is waiting, and failed once it is stale', async () => {
    stored.doc = { status: 'reading', startedAt: new Date().toISOString() };
    const fresh = await loadReplay(OWNER, BALL);
    expect(fresh.ok && fresh.data.poseRecord.state).toBe('reading');
    expect(fresh.ok && fresh.data.pose).toBeNull();
    stored.doc = { status: 'reading', startedAt: new Date(Date.now() - 31 * 60 * 1000).toISOString() };
    const stale = await loadReplay(OWNER, BALL);
    expect(stale.ok && stale.data.poseRecord.state).toBe('failed');
    stored.doc = { status: 'failed', reason: 'No batter was found in this clip.' };
    const failed = await loadReplay(OWNER, BALL);
    expect(failed.ok && failed.data.poseRecord).toEqual({ state: 'failed', reason: 'No batter was found in this clip.' });
  });
  it('never touches the keypoints for someone who may not see the clip', async () => {
    stored.doc = POSE;
    state.booked = false;
    const stranger = await loadReplay(COACH, BALL);
    expect(stranger.ok).toBe(false);
    state.booked = true; state.junior = true;
    const noDbs = await loadReplay(COACH, BALL);
    expect(noDbs.ok).toBe(false);
    state.locked = { error: 'locked' };
    const locked = await loadReplay(OWNER, BALL);
    expect(locked.ok).toBe(false);
    expect(stored.downloads).toEqual([]);
  });
});
