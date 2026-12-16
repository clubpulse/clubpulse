// From the on-device ball reading to the samples and moments the replay draws. Pure, so it can be tested on synthetic tracks.
import type { TrackResult } from '@/lib/analysis/ball-track';
import { BALL_GATE } from './confidence';
import type { BatLine } from './bat';
import type { BallSample, ReplayEvents } from './types';

/** A frame the ball was only predicted in, not seen. Always below the ball gate, so it is drawn dotted. */
export const PREDICTED_CONF = 0.25;
const SAMPLE_FPS = 30;

/**
 * One sample per sampled frame from the first sighting on. A frame where the tracker saw the ball carries its own confidence;
 * a frame where it only carried the path forward is marked unsure. Positions are turned into the 0 to 1 picture.
 */
export function samplesFromTrack(r: TrackResult, fps = SAMPLE_FPS): BallSample[] {
  if (!r.ball_positions.length) return [];
  const w = r.resolution.w, h = r.resolution.h;
  const seen = new Map(r.ball_positions.map((p) => [p.frame, p]));
  const first = r.ball_positions[0].frame;
  const out: BallSample[] = [];
  r.trajectory.forEach((pt, j) => {
    const frame = first + j;
    const hit = seen.get(frame);
    out.push({ t: (frame + 0.5) / fps, x: Math.min(1, Math.max(0, (hit ? hit.x : pt.x) / w)), y: Math.min(1, Math.max(0, (hit ? hit.y : pt.y) / h)), conf: hit ? Math.min(1, Math.max(0, hit.confidence)) : PREDICTED_CONF });
  });
  return out;
}

/** Sharpest turn of the ball's direction after `after`, in degrees, with the time it happens. A bat or pad changes the path; a gap does not. */
export function sharpestTurn(ball: BallSample[], after: number): { t: number; deg: number } | null {
  let best: { t: number; deg: number } | null = null;
  const pts = ball.filter((s) => s.t >= after);
  for (let i = 2; i < pts.length - 2; i++) {
    const a = pts[i - 2], b = pts[i], c = pts[i + 2];
    if (a.conf < BALL_GATE || b.conf < BALL_GATE || c.conf < BALL_GATE) continue;
    const v1 = { x: b.x - a.x, y: b.y - a.y }, v2 = { x: c.x - b.x, y: c.y - b.y };
    const m1 = Math.hypot(v1.x, v1.y), m2 = Math.hypot(v2.x, v2.y);
    if (m1 < 1e-4 || m2 < 1e-4) continue;
    const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / (m1 * m2)));
    const deg = (Math.acos(cos) * 180) / Math.PI;
    if (!best || deg > best.deg) best = { t: b.t, deg };
  }
  return best;
}

/** How close the ball must pass to the bat tip or the hands, as a share of the picture width, to count as contact. */
export const CONTACT_REACH = 0.07;
/** A turn of the ball's path under this is not a hit. */
export const MIN_TURN_DEG = 35;

/**
 * Impact is the moment the ball is closest to the bat after it has bounced, if it comes within reach of it AND its path turns;
 * a ball that goes through to the keeper or the stumps without turning has no impact, so a leave is not marked as a shot.
 * Null means not found: the screen then has no jump-to-impact and no numbers at impact.
 */
export function findImpact(ball: BallSample[], bat: BatLine[], bounceT: number | null, aspect: number): number | null {
  const sure = ball.filter((s) => s.conf >= BALL_GATE && (bounceT == null || s.t >= bounceT));
  if (!sure.length || !bat.length) return null;
  let best: { t: number; d: number } | null = null;
  for (const s of sure) {
    const near = bat.reduce<BatLine | null>((b, l) => (!b || Math.abs(l.t - s.t) < Math.abs(b.t - s.t) ? l : b), null);
    if (!near || Math.abs(near.t - s.t) > 0.06) continue;
    const d = Math.min(Math.hypot((s.x - near.tip.x) * aspect, s.y - near.tip.y), Math.hypot((s.x - near.hands.x) * aspect, s.y - near.hands.y));
    if (!best || d < best.d) best = { t: s.t, d };
  }
  if (!best || best.d > CONTACT_REACH) return null;
  const turn = sharpestTurn(ball, best.t - 0.12);
  if (!turn || turn.deg < MIN_TURN_DEG || Math.abs(turn.t - best.t) > 0.15) return null;
  return turn.t;
}

export function eventsFromTrack(r: TrackResult, samples: BallSample[], fps = SAMPLE_FPS): ReplayEvents {
  return {
    releaseT: samples.length ? samples[0].t : null,
    bounceT: r.bounce_frame != null ? (r.bounce_frame + 0.5) / fps : null,
    impactT: null,
  };
}
