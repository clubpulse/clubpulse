// The gates. One place says when an overlay or a number may be shown. Below a gate the screen shows the plain "not clear" line,
// never a confident guess. Thresholds are constants so the tests and the screen cannot drift apart.
import { MIN_VISIBILITY, type Landmark } from '@/lib/analysis/pose-metrics';
import type { BallSample, PoseSample, ReplayEvents } from './types';

/** A ball position at or above this is drawn solid. Below it the path is dotted. */
export const BALL_GATE = 0.5;
/** A gap in detections longer than this is bridged with a dotted line, not a solid one. */
export const BALL_MAX_GAP_S = 0.12;
/** A marker (release, bounce, impact) is solid only with a sure ball position within this many seconds of the event. */
export const MARKER_NEAR_S = 0.1;

/** Joints must be seen at least this well before they are drawn or measured. */
export const JOINT_GATE = 0.6;
/** The bat needs this many readable moments around impact before it is drawn. */
export const BAT_MIN_SAMPLES = 4;
export const BAT_WINDOW_S = 0.3;
export const BAT_NOT_CLEAR = 'Bat not clear in this clip';
export const NOT_MEASURABLE = 'Not measurable from this angle';

export type Marker = { kind: 'release' | 'bounce' | 'impact'; t: number; x: number; y: number; sure: boolean };

/**
 * Where the three markers sit. The position is the nearest detected ball position to the event. A marker with no ball position
 * near it is left out; one with only an unsure position is drawn hollow (`sure: false`).
 */
export function ballMarkers(ball: BallSample[], events: ReplayEvents): Marker[] {
  const out: Marker[] = [];
  const kinds: Array<[Marker['kind'], number | null]> = [['release', events.releaseT], ['bounce', events.bounceT], ['impact', events.impactT]];
  for (const [kind, t] of kinds) {
    if (t == null || !ball.length) continue;
    let best: BallSample | null = null;
    for (const s of ball) if (!best || Math.abs(s.t - t) < Math.abs(best.t - t)) best = s;
    if (!best || Math.abs(best.t - t) > MARKER_NEAR_S) continue;
    out.push({ kind, t, x: best.x, y: best.y, sure: best.conf >= BALL_GATE });
  }
  return out;
}

export const jointOk = (lm: Landmark[] | undefined, ...ids: number[]): boolean =>
  !!lm && ids.every((i) => !!lm[i] && Number.isFinite(lm[i].x) && Number.isFinite(lm[i].y) && (lm[i].visibility ?? 0) >= JOINT_GATE);

/** The pose moment nearest t, or null when none is within `maxS`. */
export function nearestPose(pose: PoseSample[], t: number, maxS = 0.08): PoseSample | null {
  let best: PoseSample | null = null;
  for (const p of pose) if (!best || Math.abs(p.t - t) < Math.abs(best.t - t)) best = p;
  return best && Math.abs(best.t - t) <= maxS ? best : null;
}

export { MIN_VISIBILITY };
