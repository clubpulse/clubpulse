// The Hawk-Eye style review, as data: four shots under four seconds, each with where the camera starts and ends, and what the ball and the
// markers are doing. Pure, so it is tested; the scene only reads it.
import { PITCH_LENGTH, POPPING_CREASE_Y_BOWLER, STUMPS_Y_BATTER, STUMPS_Y_BOWLER } from '../constants';
import type { DrsTrack } from '../view';
import { flight, type Capsule, type Flight } from './ballpath';
import { lerpCam, smooth, type Cam } from './camera';
import { toWorld, type V3 } from './frame';

export type ShotId = 'behind' | 'side' | 'stumps' | 'settle';
export type CamPose = { pos: V3; target: V3; fov: number };
export type Shot = { id: ShotId; t0: number; t1: number; from: CamPose; to: CamPose };
export type Pt = { x: number; y: number; z: number };

/** A DRS point (x across, h height, z metres from the bowler's stumps) in the ground frame. */
export const drsPt = (p: { x: number; h: number; z: number }): Pt => ({ x: p.x, y: STUMPS_Y_BOWLER - p.z, z: p.h });
const pose = (px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number): CamPose => ({ pos: toWorld(px, py, pz), target: toWorld(tx, ty, tz), fov });

export const SEQ_TOTAL_LBW = 3.9;
export const SEQ_TOTAL_SIMPLE = 2.6;
export const BALL_R = 0.0357;

export type Path = { pre: Pt[]; post: Pt[]; projected: Pt[]; flight: Flight; hit: Pt | null };

/** The tracked flight (hand to pitch to the first collision) and the projected path (from that collision on), as ground-frame points. The path is the
 *  ball's real ballistic motion; `colliders` (the batter) stop it at the first thing it touches. */
export function trackPath(t: DrsTrack, colliders: Capsule[] = [], n = 44): Path {
  if (!t.bounce) { const f = flight({ release: { x: 0, y: 0, z: 1 }, bounce: { x: 0, y: 0 }, paceMs: null, impact: null, stump: null }, 2); return { pre: [], post: [], projected: [], flight: f, hit: null }; }
  const rel = drsPt(t.release), tgt = t.impact ?? t.end, st = t.projected ?? t.end;
  const f = flight({
    release: rel, bounce: { x: t.bounce.x, y: STUMPS_Y_BOWLER - t.bounce.z }, paceMs: t.paceMs,
    impact: t.impact ? drsPt(t.impact) : null, stump: st ? { x: st.x, z: st.h } : tgt ? { x: tgt.x, z: tgt.h } : null, colliders,
  }, n);
  return { pre: f.pre, post: f.tracked, projected: f.projected, flight: f, hit: f.hit };
}

/** Where the ball is during a shot's own clock: it falls to the pitch in shot one, and the replay in shot two shows it rising to the pad. */
export type Events = { pitching: number; impact: number; stumps: number };

export function lbwSequence(t: DrsTrack, colliders: Capsule[] = []): { shots: Shot[]; total: number; events: Events; path: Path } {
  const path = trackPath(t, colliders);
  const b = path.post[0] ?? path.pre[path.pre.length - 1] ?? { x: 0, y: 0, z: 0 };
  const im = path.post[path.post.length - 1] ?? b;
  const yMid = (b.y + im.y) / 2, xMid = (b.x + im.x) / 2;
  const yb = STUMPS_Y_BOWLER, yBat = STUMPS_Y_BATTER;
  const shots: Shot[] = [
    { id: 'behind', t0: 0, t1: 1.3, from: pose(0.4, yb + 12.5, 3.6, 0, yBat + 3.6, 0.4, 17), to: pose(0.25, yb + 10.5, 3.3, 0, yBat + 3.4, 0.4, 16) },
    { id: 'side', t0: 1.3, t1: 2.5, from: pose(11, b.y + 1.0, 1.05, xMid, yMid + 0.8, 0.45, 26), to: pose(11, im.y + 1.2, 1.05, xMid, yMid - 0.2, 0.5, 24) },
    { id: 'stumps', t0: 2.5, t1: 3.5, from: pose(1.15, yBat - 3.6, 0.8, 0, yBat + 0.9, 0.33, 36), to: pose(0.85, yBat - 3.1, 0.7, 0, yBat + 0.7, 0.33, 34) },
    { id: 'settle', t0: 3.5, t1: SEQ_TOTAL_LBW, from: pose(1.4, yBat + 8.5, 2.0, 0, yBat + 0.3, 0.4, 28), to: pose(2.4, yBat + 7.0, 1.8, 0, yBat + 0.3, 0.4, 26) },
  ];
  return { shots, total: SEQ_TOTAL_LBW, events: { pitching: 1.1, impact: 2.15, stumps: 3.2 }, path };
}

/** Bowled and wide: one broadcast camera from behind the bowler, the ball falling, bouncing and carrying on, and a settle. */
export function simpleSequence(t: DrsTrack): { shots: Shot[]; total: number; events: Events; path: Path } {
  const path = trackPath(t);
  const yb = STUMPS_Y_BOWLER, yBat = STUMPS_Y_BATTER;
  const shots: Shot[] = [
    { id: 'behind', t0: 0, t1: 1.9, from: pose(0.5, yb + 12.5, 3.6, 0, yBat + 3.6, 0.4, 17), to: pose(0.3, yb + 10.0, 3.3, 0, yBat + 3.2, 0.4, 16) },
    { id: 'settle', t0: 1.9, t1: SEQ_TOTAL_SIMPLE, from: pose(0.3, yb + 10.0, 3.3, 0, yBat + 3.2, 0.4, 16), to: pose(0.9, yb + 8.6, 3.0, 0, yBat + 3.2, 0.4, 15) },
  ];
  return { shots, total: SEQ_TOTAL_SIMPLE, events: { pitching: 0.9, impact: 1.6, stumps: 1.7 }, path };
}

/** The camera at time t: it moves inside a shot and cuts between shots. */
export function camAt(shots: Shot[], t: number, aspect: number): { cam: Cam; shot: Shot } {
  const shot = shots.find((s) => t >= s.t0 && t < s.t1) ?? shots[shots.length - 1];
  const u = smooth((t - shot.t0) / (shot.t1 - shot.t0));
  return { shot, cam: lerpCam({ ...shot.from, aspect }, { ...shot.to, aspect }, u) };
}

/** How far along a stretch of a clock a value is, 0 to 1. */
export const prog = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

/** The point a fraction of the way along a polyline (by index), interpolated. */
export function along(points: Pt[], u: number): Pt {
  if (points.length === 0) return { x: 0, y: 0, z: 0 };
  const f = Math.min(1, Math.max(0, u)) * (points.length - 1), i = Math.min(points.length - 2, Math.floor(f)), k = f - i;
  const a = points[i], b = points[Math.min(points.length - 1, i + 1)];
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
}

export const STUMPS_PLANE_Y = STUMPS_Y_BATTER;
export const PITCH_LEN = PITCH_LENGTH;

/** The wide camera behind the bowler used for the pre-rendered still of the review (low-end devices, and the loading picture). */
/** A long lens behind the bowler's stumps, tight on the batter: what a coach sees over the bowler's shoulder */
export const batterStillCam = (aspect: number): Cam => ({ pos: toWorld(0.4, STUMPS_Y_BOWLER + 12.5, 2.4), target: toWorld(0, STUMPS_Y_BATTER, 0.95), fov: 6.2, aspect });
/** Square of the wicket on the off side of a right-hander, tight on the batter: side-on, the view a coach teaches from */
export const batterSideCam = (aspect: number, sign = 1): Cam => ({ pos: toWorld(sign * 9, STUMPS_Y_BATTER + 0.9, 1.3), target: toWorld(0, STUMPS_Y_BATTER + 0.7, 0.85), fov: 13, aspect });
export const drsStillCam = (aspect: number): Cam => ({ pos: toWorld(0.4, STUMPS_Y_BOWLER + 12.5, 3.6), target: toWorld(0, STUMPS_Y_BATTER + 3.6, 0.4), fov: 17, aspect });
/** The tilted-ground and crease cameras for stills: the same ones the live scene uses. */
export const creaseStillCam = (aspect: number): Cam => ({ pos: toWorld(-0.9, POPPING_CREASE_Y_BOWLER + 1.25, 0.62), target: toWorld(0.12, POPPING_CREASE_Y_BOWLER - 0.12, 0.12), fov: 34, aspect });
