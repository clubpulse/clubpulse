/** @jest-environment node */
// The server-stored body keypoints for one ball: what is accepted, how it maps into the replay's layout, and how it is removed.
jest.mock('server-only', () => ({}));
import { CLIP_POSE_VERSION, parseClipPose, poseSamples, POSE_BUCKET, posePathFor, withPose, type ClipPose } from '@/lib/net-lab/replay/clip-pose';
import { timeoutMs } from '@/lib/net-lab/tracker';
import { REPLAY_VERSION, type ReplayAnalysis } from '@/lib/net-lab/replay/types';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({
  accountLockFor: async () => ({ locked: false }), LOCK_MESSAGES: { needs_parent: 'x' }, LOCKED_ACTION_ERROR: 'x', underEighteenLockEnabled: () => false,
}));
import { analyseBall, deleteBall } from '@/lib/net-lab/service';

/** A standing person, front-on: COCO order nose, eyes, ears, shoulders, elbows, wrists, hips, knees, ankles. */
function person(score = 0.9): Array<[number, number, number]> {
  const p = (x: number, y: number): [number, number, number] => [x, y, score];
  return [p(0.5, 0.2), p(0.49, 0.19), p(0.51, 0.19), p(0.47, 0.2), p(0.53, 0.2), p(0.45, 0.32), p(0.55, 0.32), p(0.43, 0.45), p(0.57, 0.45),
    p(0.44, 0.56), p(0.56, 0.56), p(0.47, 0.58), p(0.53, 0.58), p(0.47, 0.75), p(0.53, 0.75), p(0.47, 0.92), p(0.53, 0.92)];
}
const doc = (n = 8, kp: ClipPose['frames'][number]['kp'] = person()): ClipPose => ({
  version: CLIP_POSE_VERSION, models: { pose: 'rtmpose-m' }, fps: 30, sourceFps: 30, width: 1920, height: 1080,
  frames: Array.from({ length: n }, (_, i) => ({ i, t: i / 30, kp })),
});

describe('parseClipPose', () => {
  it('accepts a good document and keeps it as sent', () => { expect(parseClipPose(doc())).toEqual(doc()); });
  it.each([
    ['not an object', 'x'], ['wrong version', { ...doc(), version: 9 }], ['no size', { ...doc(), width: 0 }], ['no frames array', { ...doc(), frames: 'x' }],
    ['every frame empty', { ...doc(), frames: [{ i: 0, t: 0, kp: null }] }],
  ])('refuses %s', (_n, v) => { expect(parseClipPose(v)).toBeNull(); });
  it('drops a frame with the wrong number of points or a non-number, and keeps the rest', () => {
    const bad = { ...doc(3), frames: [{ i: 0, t: 0, kp: person().slice(0, 16) }, { i: 1, t: 0.03, kp: [...person().slice(1), ['x', 0, 0]] }, { i: 2, t: 0.06, kp: person() }] };
    expect(parseClipPose(bad)?.frames.map((f) => f.i)).toEqual([2]);
  });
  it('refuses a document with too many frames', () => { expect(parseClipPose({ ...doc(1), frames: Array.from({ length: 1201 }, (_, i) => ({ i, t: i, kp: person() })) })).toBeNull(); });
});

describe('poseSamples', () => {
  it('maps the 17 points into the 33-point layout and leaves what RTMPose cannot give missing', () => {
    const [s] = poseSamples(doc(1));
    expect(s.lm).toHaveLength(33);
    expect(s.lm[11]).toMatchObject({ x: 0.45, y: 0.32 });          // left shoulder
    expect(s.lm[11].visibility).toBeGreaterThan(0.9);
    expect(s.lm[29].visibility).toBe(0);                            // heel: not in COCO 17
    expect(s.lm[31].visibility).toBe(0);                            // foot index: not in COCO 17
  });
  it('gives a low visibility to a low score, so the gates hide it', () => {
    const k = person();
    k[9] = [k[9][0], k[9][1], 0.35];                                // a wrist just over the 0.3 line
    const [s] = poseSamples(doc(1, k));
    expect(s.lm[15].visibility).toBeLessThan(0.3);
    expect(poseSamples(doc(1, person(0.2)))).toHaveLength(0);       // a whole frame under the line is held, not drawn
  });
  it('skips a moment with nobody in it', () => { expect(poseSamples({ ...doc(2), frames: [{ i: 0, t: 0, kp: null }, { i: 1, t: 0.03, kp: person() }] })).toHaveLength(1); });
});

const base = (): ReplayAnalysis => ({ version: REPLAY_VERSION, fps: 30, duration: 1, width: 1920, height: 1080, ball: [], events: { releaseT: null, bounceT: null, impactT: null }, pose: [], view: null, source: 'device', world: null });

describe('withPose', () => {
  it('adds the body and works out front-on or side-on from the stance', () => {
    const a = withPose(base(), doc(8));
    expect(a.pose).toHaveLength(8);
    expect(a.view?.view).toBe('front');
  });
  it('is the same reading every time for the same document', () => { expect(JSON.stringify(withPose(base(), doc(8)))).toBe(JSON.stringify(withPose(base(), doc(8)))); });
  it('leaves the body empty and the view unknown when nothing was stored', () => {
    const a = withPose({ ...base(), pose: [{ t: 0, lm: [] }], view: { view: 'side', confident: true } }, null);
    expect(a.pose).toEqual([]);
    expect(a.view).toBeNull();
  });
  it('never carries an on-device pose from an older cache entry: version 1 is not trusted', () => { expect(REPLAY_VERSION).toBeGreaterThanOrEqual(2); });
});

describe('the tracker wait', () => {
  it('is 8 seconds unless set, and only a sane setting is taken', () => {
    expect(timeoutMs({})).toBe(8000);
    expect(timeoutMs({ NET_LAB_TRACKER_TIMEOUT_MS: '45000' })).toBe(45000);
    for (const bad of ['0', '999', '120001', 'x', '']) expect(timeoutMs({ NET_LAB_TRACKER_TIMEOUT_MS: bad })).toBe(8000);
  });
});

const ballRow = { id: 'b1', session_id: 's1', ball_index: 0, analysis_state: 'pending', ball_speed_kph: null, shot_speed_kph: null, line: null, length: null, projected_runs: null, runs: null, is_wicket: false, wagon_deg: null, tracker_note: null, uploaded_at: '2026-12-16T10:00:00.000Z', storage_path: 'u/s1/b1.mp4' };
const sessionRow = { id: 's1', over_choice: 6, handedness: 'RHB', camera_end: 'bowler', started_at: new Date().toISOString(), ends_at: null };

function fakeDb(log: { uploads: Array<{ path: string; body: string; type: string | undefined }>; removed: string[][]; removedFrom: Array<{ bucket: string; names: string[] }> }) {
  const chain = (row: unknown): Record<string, unknown> => {
    const c: Record<string, unknown> = {};
    for (const k of ['select', 'eq', 'order', 'update', 'delete']) c[k] = () => c;
    c.maybeSingle = async () => ({ data: row, error: null });
    c.single = async () => ({ data: row, error: null });
    c.then = (r: (v: unknown) => unknown) => Promise.resolve({ data: [row], error: null }).then(r);
    return c;
  };
  return {
    from: (t: string) => chain(t === 'net_lab_sessions' ? sessionRow : ballRow),
    storage: {
      from: (bucket: string) => ({
        download: async () => ({ data: null, error: { message: 'not found' } }),
        list: async () => ({ data: [{ name: 'b1.mp4', metadata: { size: 1000 } }], error: null }),
        createSignedUrl: async () => ({ data: { signedUrl: 'https://signed.test/x' } }),
        upload: async (path: string, body: string, o?: { contentType?: string }) => { log.uploads.push({ path, body, type: o?.contentType }); return { error: null }; },
        remove: async (names: string[]) => { log.removed.push(names); log.removedFrom.push({ bucket, names }); return { error: null }; },
      }),
    },
  } as never;
}

describe('analyseBall, deleteBall and the stored pose', () => {
  const buckets = (log: { removedFrom: Array<{ bucket: string; names: string[] }> }) => log.removedFrom;
  it('never waits for the body: the ball tracker is not asked for it and nothing is stored by the analyse request', async () => {
    const log = { uploads: [] as Array<{ path: string; body: string; type: string | undefined }>, removed: [] as string[][], removedFrom: [] as Array<{ bucket: string; names: string[] }> };
    const asked: Array<Record<string, unknown>> = [];
    const tracker = { read: async (job: Record<string, unknown>) => { asked.push(job); return { state: 'ready' as const, ballSpeedKph: 100, shotSpeedKph: null, line: null, length: null, projectedRuns: null, wagonDeg: null, note: null }; } };
    const out = await analyseBall(fakeDb(log), 'someone-else', 'b1', tracker);
    expect(out.ok).toBe(true);
    expect('wantPose' in asked[0]).toBe(false);
    expect(out.ok && 'pose' in out.data).toBe(false);
    // with no NET_LAB_POSE_URL the job is simply not started, and the ball is still saved
    expect(log.uploads.every((u) => u.type === 'application/json')).toBe(true);
  });
  it('removes the keypoints from their own bucket with the clip when the ball is deleted', async () => {
    const log = { uploads: [], removed: [] as string[][], removedFrom: [] as Array<{ bucket: string; names: string[] }> };
    await deleteBall(fakeDb(log), 'u', 'b1');
    expect(buckets(log)).toEqual([
      { bucket: 'net-lab-clips', names: ['u/s1/b1.mp4'] },
      { bucket: POSE_BUCKET, names: [posePathFor('u/s1/b1.mp4')] },
    ]);
  });
});

describe('poseSamples at the 0.3 line', () => {
  const kp = (score: number) => Array.from({ length: 17 }, (_, i) => [0.4 + i * 0.01, 0.2 + i * 0.03, score] as [number, number, number]);
  const withScores = (frames: Array<[number, [number, number, number][]]>): ClipPose => ({
    version: CLIP_POSE_VERSION, models: {}, fps: 30, sourceFps: 30, width: 1920, height: 1080,
    frames: frames.map(([t, k], i) => ({ i, t, kp: k })),
  });
  it('leaves out a blurred frame whose shoulders, elbows or hips are under 0.3, so the drawing holds the last clean pose', () => {
    const doc = withScores([[0.5, kp(0.9)], [0.6, kp(0.25)], [0.63, kp(0.21)], [0.7, kp(0.9)]]);
    expect(poseSamples(doc).map((s) => s.t)).toEqual([0.5, 0.7]);
  });
  it('never draws a joint under 0.3 even in a clean frame', () => {
    const k = kp(0.9);
    k[9] = [k[9][0], k[9][1], 0.25];                       // a wrist
    const [s] = poseSamples(withScores([[0.5, k]]));
    expect(s.lm[15].visibility ?? 0).toBe(0);
    expect(s.lm[11].visibility ?? 0).toBeGreaterThan(0.5);
  });
});
