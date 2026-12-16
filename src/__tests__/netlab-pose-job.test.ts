/** @jest-environment node */
// The website's side of the pose job: what it sends the service, what it accepts back, and who may start or read it.
jest.mock('server-only', () => ({}));
import { acceptPoseCallback, poseJobBody, readPoseRecord, startPoseJob, READING_STALE_MS } from '@/lib/net-lab/replay/pose-job';
import { CLIP_POSE_VERSION, POSE_BUCKET, type ClipPose } from '@/lib/net-lab/replay/clip-pose';
import fixture from '../../netlab/tests/fixtures/pose-job.json';

const CLIP = 'u1/s1/b1.mp4';
const BALL = '0b9d5a3e-1c2f-4f4e-9a55-3a1f6a0c9c11';
const kp = Array.from({ length: 17 }, () => [0.5, 0.5, 0.9]);
const POSE: ClipPose = { version: CLIP_POSE_VERSION, models: { pose: 'rtmpose-m' }, fps: 30, sourceFps: 60, width: 1920, height: 1080, frames: [{ i: 0, t: 0, kp: kp as never }] };
const ENV = { NET_LAB_POSE_URL: 'https://pose.example/v1/pose', NET_LAB_TRACKER_KEY: 'secret' };

function db(initial: Record<string, unknown> = {}) {
  const files = new Map<string, string>(Object.entries(initial).map(([k, v]) => [k, JSON.stringify(v)]));
  const writes: Array<{ bucket: string; path: string }> = [];
  return {
    files, writes,
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: BALL, storage_path: CLIP } }) }) }) }),
    storage: { from: (bucket: string) => ({
      upload: async (path: string, body: string) => { writes.push({ bucket, path }); if (bucket === POSE_BUCKET) files.set(path, body); return { error: null }; },
      download: async (path: string) => (bucket === POSE_BUCKET && files.has(path) ? { data: new Blob([files.get(path)!]), error: null } : { data: null, error: { message: 'none' } }),
      createSignedUrl: async () => ({ data: { signedUrl: 'https://abcd.supabase.co/signed' }, error: null }),
    }) },
  };
}
const J = `${CLIP}.json`;

describe('the request the service is sent', () => {
  it('is the shape in the shared fixture, which the service tests also send', () => {
    expect(poseJobBody({ id: fixture.ballId, storagePath: fixture.storagePath }, fixture.playbackUrl, 'https://www.shiftup.club')).toEqual(fixture);
  });
});

describe('startPoseJob', () => {
  it('marks the ball as being read, then asks the service, which answers at once with 202', async () => {
    const d = db();
    const seen: Array<{ url: string; init: RequestInit }> = [];
    const out = await startPoseJob(d as never, { id: BALL, storage_path: CLIP }, { env: ENV, fetchImpl: (async (url: string, init: RequestInit) => { seen.push({ url, init }); return new Response('{}', { status: 202 }); }) as never });
    expect(out.state).toBe('reading');
    expect(JSON.parse(d.files.get(J)!).status).toBe('reading');
    expect(seen[0].url).toBe(ENV.NET_LAB_POSE_URL);
    expect((seen[0].init.headers as Record<string, string>).Authorization).toBe('Bearer secret');
    const sent = JSON.parse(seen[0].init.body as string);
    expect(sent).toMatchObject({ version: 1, ballId: BALL, storagePath: CLIP, playbackUrl: 'https://abcd.supabase.co/signed' });
    expect(sent.callbackUrl).toMatch(/\/api\/net-lab\/pose-callback$/);
    expect('wantPose' in sent).toBe(false);
  });
  it('is off, and says so, when the service is not set up', async () => {
    const out = await startPoseJob(db() as never, { id: BALL, storage_path: CLIP }, { env: {} });
    expect(out).toMatchObject({ state: 'failed' });
  });
  it('does not send a second job while a fresh one is waiting, nor over a finished one unless forced', async () => {
    let calls = 0;
    const fetchImpl = (async () => { calls++; return new Response('{}', { status: 202 }); }) as never;
    const waiting = db({ [J]: { status: 'reading', startedAt: new Date().toISOString() } });
    await startPoseJob(waiting as never, { id: BALL, storage_path: CLIP }, { env: ENV, fetchImpl, force: true });
    const done = db({ [J]: POSE });
    await startPoseJob(done as never, { id: BALL, storage_path: CLIP }, { env: ENV, fetchImpl });
    expect(calls).toBe(0);
    await startPoseJob(done as never, { id: BALL, storage_path: CLIP }, { env: ENV, fetchImpl, force: true });
    expect(calls).toBe(1);
  });
  it('re-runs a job that was waiting too long, and records a failure when the service does not answer', async () => {
    const stale = db({ [J]: { status: 'reading', startedAt: new Date(Date.now() - READING_STALE_MS - 1000).toISOString() } });
    const out = await startPoseJob(stale as never, { id: BALL, storage_path: CLIP }, { env: ENV, fetchImpl: (async () => { throw new Error('down'); }) as never });
    expect(out.state).toBe('failed');
    expect((await readPoseRecord(stale as never, CLIP)).state).toBe('failed');
  });
  it('writes only to the private pose bucket, never the clips bucket', async () => {
    const d = db();
    await startPoseJob(d as never, { id: BALL, storage_path: CLIP }, { env: ENV, fetchImpl: (async () => new Response('{}', { status: 202 })) as never });
    expect(d.writes.every((w) => w.bucket === POSE_BUCKET)).toBe(true);
  });
});

describe('acceptPoseCallback', () => {
  const ok = { version: 1, ballId: BALL, storagePath: CLIP, state: 'ready', pose: POSE, reason: null };
  const reading = () => db({ [J]: { status: 'reading', startedAt: new Date().toISOString() } });
  it('stores a good result for a ball that is waiting', async () => {
    const d = reading();
    const r = await acceptPoseCallback(d as never, 'Bearer secret', ok, ENV);
    expect(r.status).toBe(200);
    expect((await readPoseRecord(d as never, CLIP)).state).toBe('ready');
  });
  it('needs the shared key, compared safely', async () => {
    for (const h of [null, 'Bearer nope', 'Bearer secre', 'secret']) expect((await acceptPoseCallback(reading() as never, h, ok, ENV)).status).toBe(401);
    expect((await acceptPoseCallback(reading() as never, 'Bearer x', ok, {})).status).toBe(503);
  });
  it('takes nothing for a ball nobody asked about, or a different clip path', async () => {
    expect((await acceptPoseCallback(db() as never, 'Bearer secret', ok, ENV)).status).toBe(409);
    expect((await acceptPoseCallback(reading() as never, 'Bearer secret', { ...ok, storagePath: 'other/x.mp4' }, ENV)).status).toBe(404);
  });
  it('does not let a finished body be overwritten by a late or repeated callback', async () => {
    const d = db({ [J]: POSE });
    expect((await acceptPoseCallback(d as never, 'Bearer secret', ok, ENV)).status).toBe(409);
  });
  it('refuses a bad document and records the failure instead', async () => {
    const d = reading();
    const r = await acceptPoseCallback(d as never, 'Bearer secret', { ...ok, pose: { nonsense: true } }, ENV);
    expect(r.status).toBe(422);
    expect((await readPoseRecord(d as never, CLIP)).state).toBe('failed');
  });
  it('records a failure the service reports, with its reason', async () => {
    const d = reading();
    await acceptPoseCallback(d as never, 'Bearer secret', { ...ok, state: 'failed', pose: null, reason: 'No batter was found in this clip.' }, ENV);
    expect(await readPoseRecord(d as never, CLIP)).toEqual({ state: 'failed', reason: 'No batter was found in this clip.' });
  });
});
