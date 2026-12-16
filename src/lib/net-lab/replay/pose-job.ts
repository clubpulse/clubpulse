// The body keypoints for one ball are read by the pose service as a background job, not inside a request. This module is the website's side:
//  - startPoseJob: marks the ball "reading", then asks the service (POST NET_LAB_POSE_URL, answered at once with 202)
//  - acceptPoseCallback: the service posts the result back; it is checked and stored
//  - readPoseRecord: what the replay page shows meanwhile ("Reading body..."), and the keypoints once they are in
// The record is one JSON file per ball in the private net-lab-pose bucket, written only here with the service role. See the job contract in
// netlab/netlab/poseservice.py and the shared example in netlab/tests/fixtures/pose-job.json.
import 'server-only';
import { timingSafeEqual } from 'node:crypto';
import { POSE_BUCKET, parseClipPose, posePathFor, type ClipPose } from './clip-pose';
import { NET_LAB_BUCKET } from '../model';

type Db = {
  storage: { from: (b: string) => {
    upload: (p: string, body: string, o: { contentType: string; upsert: boolean }) => Promise<{ error: unknown }>;
    download: (p: string) => Promise<{ data: Blob | null; error: unknown }>;
    createSignedUrl: (p: string, s: number) => Promise<{ data: { signedUrl: string } | null; error: unknown }>;
  } };
};

export type PoseRecord =
  | { state: 'ready'; pose: ClipPose }
  | { state: 'reading'; startedAt: string }
  | { state: 'failed'; reason: string }
  | { state: 'none' };

/** A job that has not come back in this long is treated as failed, so the owner can run it again. */
export const READING_STALE_MS = 30 * 60 * 1000;
/** The service downloads the clip from a link signed for this long. */
const CLIP_LINK_SECONDS = 60 * 60;
const START_TIMEOUT_MS = 8000;

const SITE = () => (process.env.NEXT_PUBLIC_APP_URL ?? 'https://www.shiftup.club').replace(/\/$/, '');

/** The body the service is sent. Kept in one place so the service's test and ours check the same shape. */
export function poseJobBody(ball: { id: string; storagePath: string }, playbackUrl: string, site = SITE()) {
  return { version: 1, ballId: ball.id, storagePath: ball.storagePath, playbackUrl, callbackUrl: `${site}/api/net-lab/pose-callback` };
}

const put = (db: Db, clipPath: string, doc: unknown) =>
  db.storage.from(POSE_BUCKET).upload(posePathFor(clipPath), JSON.stringify(doc), { contentType: 'application/json', upsert: true });

export async function readPoseRecord(db: Db, clipPath: string, now = Date.now()): Promise<PoseRecord> {
  try {
    const file = await db.storage.from(POSE_BUCKET).download(posePathFor(clipPath));
    if (file.error || !file.data) return { state: 'none' };
    const raw = JSON.parse(await file.data.text()) as Record<string, unknown> | null;
    if (raw && raw.status === 'reading' && typeof raw.startedAt === 'string') {
      const age = now - Date.parse(raw.startedAt);
      return Number.isFinite(age) && age < READING_STALE_MS ? { state: 'reading', startedAt: raw.startedAt } : { state: 'failed', reason: 'The body reading did not finish.' };
    }
    if (raw && raw.status === 'failed') return { state: 'failed', reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 200) : 'The body could not be read.' };
    const pose = parseClipPose(raw);
    return pose ? { state: 'ready', pose } : { state: 'none' };
  } catch { return { state: 'none' }; }
}

/**
 * Start (or restart) the body reading for one ball. Safe to call twice: while a job is fresh it is not sent again.
 * `force` runs it again over a finished or failed one (the owner's "read again", and balls analysed before this existed).
 */
export async function startPoseJob(
  db: Db,
  ball: { id: string; storage_path: string },
  o: { force?: boolean; env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; now?: number } = {},
): Promise<PoseRecord> {
  const env = o.env ?? (process.env as Record<string, string | undefined>);
  const url = env.NET_LAB_POSE_URL?.trim();
  const key = env.NET_LAB_TRACKER_KEY?.trim();
  if (!url || !key) return { state: 'failed', reason: 'The body reader is not switched on.' };
  const current = await readPoseRecord(db, ball.storage_path, o.now);
  if (current.state === 'reading') return current;
  if (current.state === 'ready' && !o.force) return current;
  const startedAt = new Date(o.now ?? Date.now()).toISOString();
  const marker = await put(db, ball.storage_path, { status: 'reading', startedAt });
  if (marker.error) return { state: 'failed', reason: 'The body reading could not be started.' };
  const fail = async (reason: string): Promise<PoseRecord> => { await put(db, ball.storage_path, { status: 'failed', reason, at: startedAt }); return { state: 'failed', reason }; };
  try {
    const signed = await db.storage.from(NET_LAB_BUCKET).createSignedUrl(ball.storage_path, CLIP_LINK_SECONDS);
    if (signed.error || !signed.data?.signedUrl) return await fail('The clip could not be reached.');
    const res = await (o.fetchImpl ?? fetch)(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify(poseJobBody({ id: ball.id, storagePath: ball.storage_path }, signed.data.signedUrl)),
      signal: AbortSignal.timeout(START_TIMEOUT_MS),
    });
    if (res.status !== 202 && !res.ok) return await fail('The body reader is not ready.');
    return { state: 'reading', startedAt };
  } catch { return await fail('The body reader is not ready.'); }
}

const sameKey = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export type CallbackResult = { status: number; body: { ok: boolean; error?: string } };

/** The service's result. Accepted only with the shared key, for a ball that is waiting for it, and only if it is a real pose document. */
export async function acceptPoseCallback(
  db: Db & { from: (t: string) => { select: (c: string) => { eq: (c: string, v: string) => { maybeSingle: () => Promise<{ data: unknown }> } } } },
  authorization: string | null,
  raw: unknown,
  env: Record<string, string | undefined> = process.env as Record<string, string | undefined>,
): Promise<CallbackResult> {
  const key = env.NET_LAB_TRACKER_KEY?.trim();
  if (!key) return { status: 503, body: { ok: false, error: 'Not set up.' } };
  if (!authorization?.startsWith('Bearer ') || !sameKey(authorization.slice(7), key)) return { status: 401, body: { ok: false, error: 'Unauthorised.' } };
  const b = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null;
  if (!b || b.version !== 1 || typeof b.ballId !== 'string' || typeof b.storagePath !== 'string') return { status: 400, body: { ok: false, error: 'Bad request.' } };
  const { data } = await db.from('net_lab_balls').select('id, storage_path').eq('id', b.ballId).maybeSingle();
  const ball = data as { id: string; storage_path: string | null } | null;
  if (!ball || !ball.storage_path || ball.storage_path !== b.storagePath) return { status: 404, body: { ok: false, error: 'Unknown ball.' } };
  // only a ball that is waiting for a result takes one: nothing can be pushed onto a ball nobody asked for
  const waiting = await readPoseRecord(db, ball.storage_path);
  if (waiting.state !== 'reading') return { status: 409, body: { ok: false, error: 'Not waiting for a result.' } };
  if (b.state === 'ready') {
    const pose = parseClipPose(b.pose);
    if (pose) { await put(db, ball.storage_path, pose); return { status: 200, body: { ok: true } }; }
    await put(db, ball.storage_path, { status: 'failed', reason: 'The body reading was not usable.' });
    return { status: 422, body: { ok: false, error: 'Not a pose document.' } };
  }
  const reason = typeof b.reason === 'string' ? b.reason.slice(0, 200) : 'The body could not be read.';
  await put(db, ball.storage_path, { status: 'failed', reason });
  return { status: 200, body: { ok: true } };
}
