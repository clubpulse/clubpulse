// The ball's path on the pitch, for the side panel. The tracker's own metre path is used as it comes. With none, a rough path is drawn
// from the pixel track and always marked `estimated`, so the panel draws it dotted and says so. It is never presented as measured.
import type { CameraEnd } from '../model';
import type { BallSample, PitchSample, ReplayEvents } from './types';

export const PITCH_LENGTH_M = 20.12;
export const RELEASE_HEIGHT_M = 2.1;
/** Frame width taken as this many metres at the pitch, for the sideways estimate. */
const FRAME_WIDTH_M = 3;

export type PitchPath = { samples: PitchSample[]; estimated: boolean };

export function pitchPath(world: PitchSample[] | null, ball: BallSample[], events: ReplayEvents, cameraEnd: CameraEnd): PitchPath | null {
  if (world && world.length >= 3) return { samples: world, estimated: false };
  const pts = ball.filter((s) => (events.releaseT == null || s.t >= events.releaseT - 0.05) && (events.impactT == null || s.t <= events.impactT + 0.05));
  if (pts.length < 4) return null;
  const y0 = pts[0].y, y1 = pts[pts.length - 1].y;
  if (Math.abs(y1 - y0) < 0.05) return null;
  const x0 = pts[0].x;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  const bounceT = events.bounceT != null && events.bounceT > t0 && events.bounceT < t1 ? events.bounceT : null;
  const samples = pts.map<PitchSample>((s) => {
    const along = Math.min(1, Math.max(0, (s.y - y0) / (y1 - y0)));
    const z = cameraEnd === 'bowler' ? along * PITCH_LENGTH_M : (1 - along) * PITCH_LENGTH_M;
    let height: number;
    if (bounceT == null) height = RELEASE_HEIGHT_M * (1 - (s.t - t0) / (t1 - t0)) ** 2;
    else if (s.t <= bounceT) height = RELEASE_HEIGHT_M * (1 - (s.t - t0) / (bounceT - t0)) ** 2;
    else height = 0.9 * Math.sin((Math.PI * (s.t - bounceT)) / (2 * (t1 - bounceT)));
    return { t: s.t, x: (s.x - x0) * FRAME_WIDTH_M, y: Math.max(0, height), z };
  });
  return { samples, estimated: true };
}

/** Where the ball is on the path at time t. Null before the first or after the last sample. */
export function pitchAt(path: PitchPath, t: number): PitchSample | null {
  const s = path.samples;
  if (!s.length || t < s[0].t || t > s[s.length - 1].t) return null;
  let i = 0;
  while (i < s.length - 2 && s[i + 1].t <= t) i++;
  const a = s[i], b = s[i + 1];
  const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  return { t, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
}
