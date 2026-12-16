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

/** How finely the scan around impact is stepped, in seconds (a hundred and twentieth: finer than any phone clip) */
const SCAN_STEP = 1 / 120;
/** How far either side of the body-and-hand estimate the scan looks, in seconds */
const SCAN_HALF = 0.15;
/** Two ball sightings further apart than this are not joined by a straight line */
const BALL_GAP = 0.09;

export type ImpactStill = { t: number; kind: 'ball' | 'estimated' };

const ballAt = (sure: BallSample[], t: number): { x: number; y: number } | null => {
  const after = sure.find((s) => s.t >= t);
  const before = [...sure].reverse().find((s) => s.t <= t);
  if (!before || !after) return null;
  if (after.t - before.t > BALL_GAP) return null;
  const u = after.t > before.t ? (t - before.t) / (after.t - before.t) : 0;
  return { x: before.x + (after.x - before.x) * u, y: before.y + (after.y - before.y) * u };
};

const batAtTime = (bat: BatLine[], t: number): BatLine | null => {
  const near = bat.reduce<BatLine | null>((b, l) => (!b || Math.abs(l.t - t) < Math.abs(b.t - t) ? l : b), null);
  return near && Math.abs(near.t - t) <= 0.06 ? near : null;
};

/**
 * The impact moment, and whether it is the ball touching the bat or only an estimate. The turn of the ball's path (findImpact) only
 * narrows the search to a short window. Inside it the ball and the bat are stepped finely and impact is the first time the ball is on the
 * bat line. That is claimed ('ball') only when the bat lines were measured from the picture; a bat worked out from the forearm is a guess,
 * so a time found against it stays 'estimated'. No impact at all (a leave, no bat, no turn) is null, as before.
 */
export function impactStill(ball: BallSample[], bat: BatLine[], bounceT: number | null, aspect: number): ImpactStill | null {
  const approx = findImpact(ball, bat, bounceT, aspect);
  if (approx == null) return null;
  const sure = ball.filter((s) => s.conf >= BALL_GATE);
  const lines = bat.filter((l) => l.measured);
  if (lines.length === 0) return { t: approx, kind: 'estimated' };
  const reach = (b: { x: number; y: number }, l: BatLine) => {
    // Distance from the ball to the bat, hands to tip, in a picture where x and y are the same length
    const ax = l.hands.x * aspect, ay = l.hands.y, bx = l.tip.x * aspect, by = l.tip.y, px = b.x * aspect, py = b.y;
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    const u = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2)) : 0;
    return { d: Math.hypot(px - (ax + u * dx), py - (ay + u * dy)), u, len: Math.sqrt(len2) };
  };
  for (let t = Math.max(0, approx - SCAN_HALF); t <= approx + SCAN_HALF; t += SCAN_STEP) {
    const b = ballAt(sure, t), l = batAtTime(lines, t);
    if (!b || !l) continue;
    const r = reach(b, l);
    // On the blade (past the hands), within the bat's half width and a ball's radius of it
    if (r.u >= 0.3 && r.d <= 0.07 * r.len + 0.006) return { t, kind: 'ball' };
  }
  return { t: approx, kind: 'estimated' };
}

export function eventsFromTrack(r: TrackResult, samples: BallSample[], fps = SAMPLE_FPS): ReplayEvents {
  return {
    releaseT: samples.length ? samples[0].t : null,
    bounceT: r.bounce_frame != null ? (r.bounce_frame + 0.5) / fps : null,
    impactT: null,
  };
}
