// The server side of the real-clip replay: may this person open this ball's clip, and if so a short signed link to it.
// Owner or a linked coach only. The under-18 consent lock (netLabGate) and the coach's DBS check are the same ones the rest of the app uses.
import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { coachAccess } from '@/lib/launch/rules';
import { ukToday } from '@/lib/utils/uk-date';
import { NET_LAB_BUCKET, type CameraEnd, type Hand } from '../model';
import { netLabGate } from '../service';
import { replayAccess } from './access';
import { readPoseRecord, type PoseRecord } from './pose-job';
import type { ClipPose } from './clip-pose';

/** The link lives only as long as someone watches. The page is opened again for a fresh one. */
export const REPLAY_LINK_SECONDS = 15 * 60;

export type ReplayLoad =
  | { ok: true; data: { ballId: string; clipUrl: string; hand: Hand; cameraEnd: CameraEnd; label: string; as: 'owner' | 'coach'; storagePath: string; pose: ClipPose | null; poseRecord: PoseRecord; releaseKph: number | null } }
  | { ok: false; status: number; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const none = (status: number, error: string): ReplayLoad => ({ ok: false, status, error });

export async function loadReplay(viewerId: string, ballId: string): Promise<ReplayLoad> {
  if (!UUID.test(ballId)) return none(404, 'Ball not found.');
  const db = createAdminClient();
  const { data: ball } = await db.from('net_lab_balls').select('id, user_id, session_id, ball_index, storage_path, uploaded_at, ball_speed_kph').eq('id', ballId).maybeSingle();
  const row = ball as { id: string; user_id: string; session_id: string; ball_index: number; storage_path: string | null; uploaded_at: string | null; ball_speed_kph?: number | string | null } | null;
  if (!row) return none(404, 'Ball not found.');
  const ownerId = row.user_id;

  let coachLinked = false, ownerJunior = false, access: 'full' | 'limited' | null = null;
  if (viewerId !== ownerId) {
    const { data: booked } = await db.from('coaching_bookings').select('id').eq('coach_user_id', viewerId).eq('player_user_id', ownerId).neq('status', 'cancelled').limit(1);
    coachLinked = ((booked ?? []) as unknown[]).length > 0;
    if (coachLinked) {
      // junior by the club's marking or by date of birth: the same rule the coach chat uses
      const [{ data: dbs }, state] = await Promise.all([
        db.from('dbs_checks').select('status, expiry_date').eq('user_id', viewerId),
        accountLockFor(db, ownerId).catch(() => null),
      ]);
      access = coachAccess((dbs ?? []) as Array<{ status: string; expiry_date: string | null }>, ukToday());
      // if the age cannot be worked out, treat the player as a junior: the coach then needs a full DBS check
      ownerJunior = state ? state.junior : true;
    }
  }
  // the owner's own lock: the same check the upload and analyse routes make
  const locked = await netLabGate(ownerId);
  const verdict = replayAccess({ viewerId, ownerId, coachLinked, ownerJunior, coachAccess: access, ownerLocked: !!locked });
  if (!verdict.ok) return none(verdict.status, verdict.error);
  if (!row.storage_path || !row.uploaded_at) return none(404, 'This ball has no clip.');

  const { data: session } = await db.from('net_lab_sessions').select('handedness, camera_end').eq('id', row.session_id).maybeSingle();
  const s = session as { handedness: string; camera_end: string } | null;
  if (!s) return none(404, 'Ball not found.');
  const signed = await db.storage.from(NET_LAB_BUCKET).createSignedUrl(row.storage_path, REPLAY_LINK_SECONDS);
  if (signed.error || !signed.data?.signedUrl) return none(502, 'The clip could not be loaded.');
  // the body keypoints the tracker service stored for this ball; read only now, after the checks above
  const poseRecord = await readPoseRecord(db as never, row.storage_path);
  return {
    ok: true,
    data: { ballId: row.id, clipUrl: signed.data.signedUrl, hand: s.handedness === 'LHB' ? 'LHB' : 'RHB', cameraEnd: s.camera_end === 'batter' ? 'batter' : 'bowler', label: `Ball ${row.ball_index + 1}`, as: verdict.as, storagePath: row.storage_path, pose: poseRecord.state === 'ready' ? poseRecord.pose : null, poseRecord, releaseKph: row.ball_speed_kph == null || !Number.isFinite(Number(row.ball_speed_kph)) ? null : Number(row.ball_speed_kph) },
  };
}
