// Net Lab sessions and balls. Writes go through the signed-in user's client, so row level
// security and the consent trigger both apply. Clips are uploaded with a signed URL to the
// private net-lab-clips bucket. The tracker is asked only from analyseBall.

import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor, LOCK_MESSAGES, LOCKED_ACTION_ERROR, underEighteenLockEnabled } from '@/lib/account/lock';
import {
  CLIP_BYTES, NET_LAB_BUCKET, OPEN_BALL_CAP, OPEN_MINUTES, extensionFor, sessionClosed, toBall, toSession,
  type BallRow, type CameraEnd, type Hand, type NetLabBall, type NetLabSession, type OverChoice, type RunValue, type SessionRow, type SessionSummary,
} from './model';
import { gvhmrAllowed, type BodyMotion, type KeyPose } from './contest/bodyspec';
import { POSE_BUCKET, posePathFor } from './replay/clip-pose';
import { startPoseJob } from './replay/pose-job';
import { paceStorageOn } from './pace';
import { trackerFromEnv, type BallShotTracker, type TrackerReading } from './tracker';

type Db = SupabaseClient;

export type ApiFail = { ok: false; status: number; error: string; locked?: boolean; reason?: string | null };
export type ApiOk<T> = { ok: true; data: T };
export type ApiResult<T> = ApiOk<T> | ApiFail;

const fail = (status: number, error: string, extra?: Pick<ApiFail, 'locked' | 'reason'>): ApiFail => ({ ok: false, status, error, ...extra });
const consentFail = (): ApiFail => fail(403, LOCK_MESSAGES.needs_parent, { locked: true, reason: 'needs_parent' });

function problem(error: { message?: string; code?: string } | null): ApiFail | null {
  if (!error) return null;
  const message = error.message ?? '';
  if (message.includes('net_lab_consent') || message.includes('row-level security')) return consentFail();
  if (error.code === '42P01' || error.code === 'PGRST205' || /schema cache|could not find the table|does not exist/i.test(message)) {
    return fail(503, 'Net Lab storage is not switched on yet.');
  }
  // The database text (constraint names, duplicate-key detail) stays in the log.
  console.error('[net-lab]', error.code ?? '', message);
  return fail(400, 'That did not work.');
}

/**
 * Next delivery number. Counting the balls still in the session reuses an index
 * that is still taken when one in the middle was deleted, and the unique
 * (session_id, ball_index) constraint then rejects every later upload.
 * Append after the highest number so the new ball stays at the end of the over.
 * Once those numbers are used up, take a freed index so a deletion still leaves room.
 */
function nextBallIndex(rows: Array<{ ball_index: number }>): number | null {
  const used = new Set(rows.map((row) => row.ball_index));
  const highest = rows.reduce((max, row) => (row.ball_index > max ? row.ball_index : max), -1);
  if (highest + 1 < OPEN_BALL_CAP) return highest + 1;
  for (let index = 0; index < OPEN_BALL_CAP; index += 1) {
    if (!used.has(index)) return index;
  }
  return null;
}

/** Same parent check as the rest of SHIFTUP. Video of an under-18 is refused without consent. */
export async function netLabGate(userId: string): Promise<ApiFail | null> {
  try {
    const state = await accountLockFor(createAdminClient(), userId);
    if (!state.locked) return null;
    return fail(403, state.message ?? LOCKED_ACTION_ERROR, { locked: true, reason: state.reason });
  } catch {
    // When the lock cannot be read and the app-wide switch is off, the database trigger still
    // refuses an under-18. Adults are not blocked by a missing admin key.
    if (!underEighteenLockEnabled()) return null;
    return consentFail();
  }
}

async function ownedSession(db: Db, userId: string, sessionId: string): Promise<{ row: SessionRow } | ApiFail> {
  const { data, error } = await db.from('net_lab_sessions').select('id, over_choice, handedness, camera_end, started_at, ends_at').eq('id', sessionId).eq('user_id', userId).maybeSingle();
  const blocked = problem(error);
  if (blocked) return blocked;
  if (!data) return fail(404, 'Session not found.');
  return { row: data as SessionRow };
}

async function ballRows(db: Db, sessionId: string): Promise<{ rows: BallRow[] } | ApiFail> {
  const { data, error } = await db.from('net_lab_balls').select(ballColumns()).eq('session_id', sessionId).order('ball_index');
  const blocked = problem(error);
  if (blocked) return blocked;
  return { rows: (data ?? []) as BallRow[] };
}

async function signClip(db: Db, path: string | null | undefined): Promise<string | null> {
  if (!path) return null;
  const { data } = await db.storage.from(NET_LAB_BUCKET).createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

async function present(db: Db, row: SessionRow, rows: BallRow[]): Promise<NetLabSession | null> {
  const hand = row.handedness as Hand;
  const views = await Promise.all(rows.map(async (ball) => {
    const path = (ball as BallRow & { storage_path?: string | null }).storage_path;
    const url = ball.uploaded_at ? await signClip(db, path) : null;
    return toBall(ball, hand, url);
  }));
  return toSession(row, views.filter((ball): ball is NetLabBall => ball !== null));
}

export async function listSessions(db: Db, userId: string): Promise<ApiResult<{ sessions: SessionSummary[] }>> {
  const { data, error } = await db.from('net_lab_sessions').select('id, over_choice, handedness, camera_end, started_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(8);
  const blocked = problem(error);
  if (blocked) return blocked;
  const sessions = (data ?? []) as Array<Pick<SessionRow, 'id' | 'over_choice' | 'handedness' | 'camera_end' | 'started_at'>>;
  if (sessions.length === 0) return { ok: true, data: { sessions: [] } };
  const { data: balls, error: ballError } = await db.from('net_lab_balls').select('session_id, runs, projected_runs, is_wicket, uploaded_at').in('session_id', sessions.map((s) => s.id)).not('uploaded_at', 'is', null);
  const ballBlocked = problem(ballError);
  if (ballBlocked) return ballBlocked;
  const bySession = new Map<string, Array<{ runs: number | string | null; projected_runs: number | string | null; is_wicket: boolean }>>();
  for (const ball of (balls ?? []) as Array<{ session_id: string; runs: number | string | null; projected_runs: number | string | null; is_wicket: boolean }>) {
    const list = bySession.get(ball.session_id) ?? [];
    list.push(ball);
    bySession.set(ball.session_id, list);
  }
  const summaries: SessionSummary[] = [];
  for (const session of sessions) {
    if (session.over_choice !== '1' && session.over_choice !== '3' && session.over_choice !== '5' && session.over_choice !== 'open') continue;
    if (session.handedness !== 'RHB' && session.handedness !== 'LHB') continue;
    if (session.camera_end !== 'bowler' && session.camera_end !== 'batter') continue;
    const mine = bySession.get(session.id) ?? [];
    let runs = 0;
    let wickets = 0;
    for (const ball of mine) {
      const manual = typeof ball.runs === 'number' ? ball.runs : ball.runs === null ? null : Number(ball.runs);
      const projected = typeof ball.projected_runs === 'number' ? ball.projected_runs : ball.projected_runs === null ? null : Number(ball.projected_runs);
      const scored = (Number.isFinite(manual) ? manual : null) ?? (Number.isFinite(projected) ? projected : null) ?? 0;
      runs += scored as number;
      if (ball.is_wicket) wickets += 1;
    }
    summaries.push({
      id: session.id,
      overs: session.over_choice,
      handedness: session.handedness,
      cameraEnd: session.camera_end,
      startedAt: session.started_at,
      balls: mine.length,
      runs,
      wickets,
    });
  }
  return { ok: true, data: { sessions: summaries } };
}

export async function createSession(db: Db, userId: string, input: { overs: OverChoice; handedness: Hand; cameraEnd: CameraEnd }): Promise<ApiResult<{ session: NetLabSession }>> {
  const gate = await netLabGate(userId);
  if (gate) return gate;
  const ends = input.overs === 'open' ? new Date(Date.now() + OPEN_MINUTES * 60 * 1000).toISOString() : null;
  const { data, error } = await db.from('net_lab_sessions').insert({
    user_id: userId,
    over_choice: input.overs,
    handedness: input.handedness,
    camera_end: input.cameraEnd,
    ends_at: ends,
  }).select('id, over_choice, handedness, camera_end, started_at, ends_at').single();
  const blocked = problem(error);
  if (blocked) return blocked;
  const session = toSession(data as SessionRow, []);
  if (!session) return fail(500, 'Could not start the session.');
  return { ok: true, data: { session } };
}

export async function readSession(db: Db, userId: string, sessionId: string): Promise<ApiResult<{ session: NetLabSession }>> {
  const owned = await ownedSession(db, userId, sessionId);
  if ('status' in owned) return owned;
  const balls = await ballRows(db, sessionId);
  if ('status' in balls) return balls;
  const session = await present(db, owned.row, balls.rows);
  if (!session) return fail(500, 'Could not read the session.');
  return { ok: true, data: { session } };
}

async function removePaths(db: Db, paths: Array<string | null | undefined>) {
  const names = paths.filter((path): path is string => !!path);
  if (names.length === 0) return;
  await db.storage.from(NET_LAB_BUCKET).remove(names);
  // the keypoints live in their own private bucket, under the clip's path; they go with the clip
  await db.storage.from(POSE_BUCKET).remove(names.map(posePathFor)).catch(() => undefined);
}

export async function deleteSession(db: Db, userId: string, sessionId: string): Promise<ApiResult<{ ok: true }>> {
  const owned = await ownedSession(db, userId, sessionId);
  if ('status' in owned) return owned;
  const balls = await ballRows(db, sessionId);
  if ('status' in balls) return balls;
  await removePaths(db, balls.rows.map((ball) => (ball as BallRow & { storage_path?: string | null }).storage_path));
  const { error } = await db.from('net_lab_sessions').delete().eq('id', sessionId).eq('user_id', userId);
  const blocked = problem(error);
  if (blocked) return blocked;
  return { ok: true, data: { ok: true } };
}

export async function prepareBall(db: Db, userId: string, sessionId: string, contentType: string): Promise<ApiResult<{ ballId: string; path: string; token: string; signedUrl: string }>> {
  const gate = await netLabGate(userId);
  if (gate) return gate;
  const ext = extensionFor(contentType);
  if (!ext) return fail(400, 'Use an mp4, webm or QuickTime clip.');
  const owned = await ownedSession(db, userId, sessionId);
  if ('status' in owned) return owned;
  // A clip that never finished uploading should not take a ball number.
  await db.from('net_lab_balls').delete().eq('session_id', sessionId).eq('user_id', userId).is('uploaded_at', null);
  const existing = await ballRows(db, sessionId);
  if ('status' in existing) return existing;
  const uploaded = existing.rows.filter((ball) => ball.uploaded_at);
  const closed = sessionClosed({
    overs: owned.row.over_choice as OverChoice,
    endsAt: owned.row.ends_at,
    ballCount: uploaded.length,
  }, new Date());
  if (closed) return fail(400, closed);
  const ballIndex = nextBallIndex(existing.rows);
  if (ballIndex === null) return fail(400, 'This session is full.');
  const ballId = crypto.randomUUID();
  const path = `${userId}/${sessionId}/${ballId}.${ext}`;
  const { error } = await db.from('net_lab_balls').insert({
    id: ballId,
    session_id: sessionId,
    user_id: userId,
    ball_index: ballIndex,
    storage_path: path,
    content_type: contentType,
    analysis_state: 'pending',
  });
  const blocked = problem(error);
  if (blocked) return blocked;
  const signed = await db.storage.from(NET_LAB_BUCKET).createSignedUploadUrl(path);
  if (signed.error || !signed.data?.token || !signed.data.signedUrl) {
    await db.from('net_lab_balls').delete().eq('id', ballId).eq('user_id', userId);
    return problem(signed.error) ?? fail(500, 'Could not prepare the upload.');
  }
  return { ok: true, data: { ballId, path: signed.data.path || path, token: signed.data.token, signedUrl: signed.data.signedUrl } };
}

type StoredBall = BallRow & { storage_path: string | null; user_id?: string; session_id: string };

async function ownedBall(db: Db, userId: string, ballId: string): Promise<{ ball: StoredBall; session: SessionRow } | ApiFail> {
  const { data, error } = await db.from('net_lab_balls').select(ballColumns()).eq('id', ballId).eq('user_id', userId).maybeSingle();
  const blocked = problem(error);
  if (blocked) return blocked;
  if (!data) return fail(404, 'Ball not found.');
  const ball = data as StoredBall;
  const owned = await ownedSession(db, userId, ball.session_id);
  if ('status' in owned) return owned;
  return { ball, session: owned.row };
}

async function fileReady(db: Db, path: string): Promise<boolean> {
  const slash = path.lastIndexOf('/');
  const folder = path.slice(0, slash);
  const name = path.slice(slash + 1);
  const { data, error } = await db.storage.from(NET_LAB_BUCKET).list(folder);
  if (error) return false;
  const file = (data ?? []).find((item) => item.name === name);
  const size = typeof file?.metadata === 'object' && file.metadata && 'size' in file.metadata ? Number((file.metadata as { size?: unknown }).size) : null;
  if (size !== null && Number.isFinite(size) && size > CLIP_BYTES) return false;
  return !!file;
}

const BALL_COLUMNS = 'id, session_id, ball_index, analysis_state, ball_speed_kph, shot_speed_kph, line, length, projected_runs, runs, is_wicket, wagon_deg, tracker_note, uploaded_at, storage_path';

/**
 * The ball pace range is stored in `ball_pace` (separate migration, applied by the owner). Until NET_LAB_PACE_STORED is "true" the
 * column is neither read nor written, so the app works before and after the migration and old rows are untouched.
 */
export function ballColumns(): typeof BALL_COLUMNS {
  // typed as the base list so the row type still infers; `ball_pace` is optional on BallRow and read through parsePace
  return (paceStorageOn() ? `${BALL_COLUMNS}, ball_pace` : BALL_COLUMNS) as typeof BALL_COLUMNS;
}

export function readingPatch(reading: TrackerReading) {
  return {
    ...(paceStorageOn() && reading.pace ? { ball_pace: reading.pace } : {}),
    analysis_state: reading.state,
    ball_speed_kph: reading.ballSpeedKph,
    shot_speed_kph: reading.shotSpeedKph,
    line: reading.line,
    length: reading.length,
    projected_runs: reading.projectedRuns,
    wagon_deg: reading.wagonDeg,
    tracker_note: reading.note,
    uploaded_at: new Date().toISOString(),
  };
}

export async function analyseBall(db: Db, userId: string, ballId: string, tracker: BallShotTracker = trackerFromEnv()): Promise<ApiResult<{ ball: NonNullable<ReturnType<typeof toBall>>; body?: BodyMotion; keys?: KeyPose }>> {
  const gate = await netLabGate(userId);
  if (gate) return gate;
  const owned = await ownedBall(db, userId, ballId);
  if ('status' in owned) return owned;
  if (!owned.ball.storage_path) return fail(400, 'This ball has no clip.');
  const ready = await fileReady(db, owned.ball.storage_path);
  if (!ready) return fail(400, 'Upload the clip first.');
  const playbackUrl = await signClip(db, owned.ball.storage_path);
  // GVHMR body motion is behind the Net Lab switch and a list of people (server settings), so everyone else never asks for it and never receives it
  const wantBody = gvhmrAllowed(userId);
  const reading = await tracker.read({
    storagePath: owned.ball.storage_path,
    playbackUrl,
    handedness: owned.session.handedness as Hand,
    cameraEnd: owned.session.camera_end as CameraEnd,
    ...(wantBody ? { wantBody: true } : {}),
  });
  // the body is read as a background job (minutes, not seconds); this never waits for it and never fails the ball
  if (owned.ball.storage_path) await startPoseJob(db as never, { id: owned.ball.id, storage_path: owned.ball.storage_path }).catch(() => undefined);
  const { data, error } = await db.from('net_lab_balls').update(readingPatch(reading)).eq('id', ballId).eq('user_id', userId).select(ballColumns()).single();
  const blocked = problem(error);
  if (blocked) return blocked;
  const ball = toBall(data as BallRow, owned.session.handedness as Hand, playbackUrl);
  if (!ball) return fail(500, 'Could not save the reading.');
  // one ball's own GVHMR motion, else that ball's own key poses; never another ball's, never a stock one
  if (wantBody && reading.body) return { ok: true, data: { ball, body: reading.body } };
  if (wantBody && reading.keys) return { ok: true, data: { ball, keys: reading.keys } };
  return { ok: true, data: { ball } };
}

export async function updateBall(db: Db, userId: string, ballId: string, patch: { runs?: RunValue | null; wicket?: boolean }): Promise<ApiResult<{ ball: NonNullable<ReturnType<typeof toBall>> }>> {
  const gate = await netLabGate(userId);
  if (gate) return gate;
  const owned = await ownedBall(db, userId, ballId);
  if ('status' in owned) return owned;
  if (!owned.ball.uploaded_at) return fail(400, 'Upload the clip first.');
  const update: { runs?: RunValue | null; is_wicket?: boolean } = {};
  if ('runs' in patch) update.runs = patch.runs ?? null;
  if ('wicket' in patch) update.is_wicket = patch.wicket === true;
  const { data, error } = await db.from('net_lab_balls').update(update).eq('id', ballId).eq('user_id', userId).select(ballColumns()).single();
  const blocked = problem(error);
  if (blocked) return blocked;
  const playbackUrl = await signClip(db, owned.ball.storage_path);
  const ball = toBall(data as BallRow, owned.session.handedness as Hand, playbackUrl);
  if (!ball) return fail(500, 'Could not update the ball.');
  return { ok: true, data: { ball } };
}

export function apiReply<T>(result: ApiResult<T>) {
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, ...(result.locked ? { locked: true, reason: result.reason ?? null } : {}) },
      { status: result.status },
    );
  }
  return NextResponse.json(result.data);
}

export async function deleteBall(db: Db, userId: string, ballId: string): Promise<ApiResult<{ ok: true }>> {
  const owned = await ownedBall(db, userId, ballId);
  if ('status' in owned) return owned;
  await removePaths(db, [owned.ball.storage_path]);
  const { error } = await db.from('net_lab_balls').delete().eq('id', ballId).eq('user_id', userId);
  const blocked = problem(error);
  if (blocked) return blocked;
  return { ok: true, data: { ok: true } };
}
