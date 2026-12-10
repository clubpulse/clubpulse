import { angleAt, DEG, wrap } from '../action-change/geometry';
import { LM, sideFor } from '../action-change/events';
import type { Hand, PoseFrame, Vec3 } from '../action-change/types';

/**
 * What each batting measure IS, as a function of a skeleton (and the bat). The measurement code applies these to
 * smoothed frames at the moment found for each event; the synthetic set applies the same functions to its
 * noise-free skeleton at the exact moment. Only the frames and the timing differ, so a test measures accuracy of the
 * reading, not agreement with itself.
 *
 * The camera frame is the frame of the pose model: x across the picture, y up, z away from the lens. The pitch
 * direction in that frame comes from the stumps (its angle to the picture), and defaults to across the picture.
 */
export type PitchAxis = { x: number; z: number };

/** The pitch direction, toward the bowler, in the camera frame, for a camera `yawDegrees` off square-on. */
export function pitchAxis(yawDegrees: number): PitchAxis {
  const r = (yawDegrees * Math.PI) / 180;
  return { x: Math.cos(r), z: Math.sin(r) };
}

/** Signed angle on the ground from the pitch direction to the horizontal part of `v`, in degrees. */
export function angleFromPitch(v: Vec3, axis: PitchAxis): number | null {
  const h = Math.hypot(v[0], v[2]);
  if (h < 1e-9) return null;
  return Math.atan2(axis.x * v[2] - axis.z * v[0], axis.x * v[0] + axis.z * v[2]) * DEG;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const hdist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export function batterSide(hand: Hand) {
  const s = sideFor(hand);
  const right = hand === 'right';
  return {
    ...s,
    backKnee: right ? LM.rKnee : LM.lKnee,
    backHip: right ? LM.rHip : LM.lHip,
    frontShoulder: right ? LM.lShoulder : LM.rShoulder,
    backShoulder: right ? LM.rShoulder : LM.lShoulder,
  };
}

/** Knee angle, degrees: 180 is a straight leg. */
export function frontKnee(f: PoseFrame, hand: Hand): number | null {
  const s = batterSide(hand);
  return angleAt(f[s.frontHip], f[s.frontKnee], f[s.frontAnkle]);
}
export function backKnee(f: PoseFrame, hand: Hand): number | null {
  const s = batterSide(hand);
  return angleAt(f[s.backHip], f[s.backKnee], f[s.backAnkle]);
}

/** How far the line from the back hip (or shoulder) to the front one is turned from the pitch direction, degrees. 0 is side-on. */
export function openness(f: PoseFrame, hand: Hand, pair: 'hip' | 'shoulder', axis: PitchAxis): number | null {
  const s = batterSide(hand);
  const line = pair === 'hip' ? sub(f[s.frontHip], f[s.backHip]) : sub(f[s.frontShoulder], f[s.backShoulder]);
  return angleFromPitch(line, axis);
}

/** Ground distance in centimetres from the head to the front knee. */
export function headOverKnee(f: PoseFrame, hand: Hand): number {
  return hdist(f[0], f[batterSide(hand).frontKnee]) * 100;
}

/** The head's position on the ground relative to the front foot, so the hips moving through the frame do not matter. */
export function headFromFoot(f: PoseFrame, hand: Hand): [number, number] {
  const a = f[batterSide(hand).frontAnkle];
  return [f[0][0] - a[0], f[0][2] - a[2]];
}

/** A weighted mean of the body's main masses. The weights are fixed and are a stand-in for a body model. */
export function centreOfMass(f: PoseFrame): Vec3 {
  const parts: [Vec3, number][] = [
    [mid(f[LM.lHip], f[LM.rHip]), 0.45],
    [mid(f[LM.lShoulder], f[LM.rShoulder]), 0.3],
    [f[0], 0.08],
    [mid(f[LM.lKnee], f[LM.rKnee]), 0.1],
    [mid(f[LM.lWrist], f[LM.rWrist]), 0.07],
  ];
  const out: Vec3 = [0, 0, 0];
  for (const [p, w] of parts) { out[0] += p[0] * w; out[1] += p[1] * w; out[2] += p[2] * w; }
  return out;
}

/** Where the centre of mass is between the two feet, as a percentage: 0 over the back foot, 100 over the front foot. */
export function shareOfBase(f: PoseFrame, hand: Hand): number | null {
  const s = batterSide(hand);
  const back = f[s.backAnkle], front = f[s.frontAnkle];
  const base = hdist(front, back);
  if (base < 0.05) return null;
  const com = centreOfMass(f);
  const ux = (front[0] - back[0]) / base, uz = (front[2] - back[2]) / base;
  return (((com[0] - back[0]) * ux + (com[2] - back[2]) * uz) / base) * 100;
}

/** Distance on the ground between the ankles, metres. */
export function strideOf(f: PoseFrame): number {
  return hdist(f[LM.lAnkle], f[LM.rAnkle]);
}

export const BAT_LENGTH = 0.85;
/** The point on the bat whose speed is reported: 80% of the way from the handle to the toe. */
export const SWEET_SPOT = 0.8;

/** The hitting point of the bat, from its handle and toe. */
export function sweetSpot(handle: Vec3, toe: Vec3): Vec3 {
  return [handle[0] + SWEET_SPOT * (toe[0] - handle[0]), handle[1] + SWEET_SPOT * (toe[1] - handle[1]), handle[2] + SWEET_SPOT * (toe[2] - handle[2])];
}

/** Bat elevation above the horizontal (handle to toe), degrees: positive is the toe above the handle. */
export function batElevation(handle: Vec3, toe: Vec3): number {
  const d = sub(toe, handle);
  return Math.atan2(d[1], Math.hypot(d[0], d[2])) * DEG;
}

/** Which way the bat points on the ground, as an angle from the line back toward the keeper. */
export function batDirection(handle: Vec3, toe: Vec3, axis: PitchAxis): number | null {
  const d = sub(toe, handle);
  const a = angleFromPitch(d, axis);
  return a === null ? null : wrap(a - 180);
}

/** The bat's lean sideways from the vertical, in the plane across the pitch, degrees. Kept for the fallback when no blade is tracked; the published face tilt is `bladeRoll`. */
export function batStickLean(handle: Vec3, toe: Vec3, axis: PitchAxis): number {
  const d = sub(toe, handle);
  // The ground direction across the pitch.
  const lat = [-axis.z, axis.x];
  return Math.atan2(d[0] * lat[0] + d[2] * lat[1], -d[1]) * DEG;
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 | null => { const l = Math.hypot(a[0], a[1], a[2]); return l < 1e-9 ? null : [a[0] / l, a[1] / l, a[2] / l]; };

/**
 * The face of the blade: how far the blade is turned about the length of the bat from square to the way the bat is
 * travelling, in degrees. 0 is a face that leads straight into the swing; positive is turned one way, negative the other.
 *
 * `u` is the bat's axis (handle to toe), `tangent` the way the bat's axis is turning (its rate of change, or any vector
 * along the swing), and `w` the width direction of the blade (from one edge to the other). The width direction has no
 * sign of its own, so the one that makes the roll smaller than 90 degrees is taken.
 * It is a property of the bat alone: it does not depend on where the camera is, only on seeing both edges.
 */
export function bladeRoll(u: Vec3, tangent: Vec3, w: Vec3): number | null {
  const un = unit(u);
  if (!un) return null;
  const perp = (v: Vec3) => unit([v[0] - un[0] * dot(v, un), v[1] - un[1] * dot(v, un), v[2] - un[2] * dot(v, un)]);
  const t = perp(tangent), ww = perp(w);
  if (!t || !ww) return null;
  const w0 = cross(un, t);
  let c = dot(ww, w0), s = -dot(ww, t);
  if (c < 0) { c = -c; s = -s; }
  return Math.atan2(s, c) * DEG;
}

/** Blade width, metres: the distance between the two edges the tracker marks. */
export const BLADE_WIDTH = 0.108;
/** How far along the bat from the handle the edges are marked, as a share of its length. */
export const BLADE_AT = 0.6;

/** Left and right landmarks swap places in a mirror image. */
const MIRROR_PAIRS: [number, number][] = [[1, 4], [2, 5], [3, 6], [7, 8], [9, 10], [11, 12], [13, 14], [15, 16], [17, 18], [19, 20], [21, 22], [23, 24], [25, 26], [27, 28], [29, 30], [31, 32]];
/**
 * The mirror image of a pose: across the picture, with left and right landmarks swapped. A left-hander is the mirror image
 * of a right-hander, so this turns one into the other and back, and every batting measure is worked out as for a right-hander.
 */
export function mirrorFrame(f: PoseFrame): PoseFrame {
  const out = f.map((p) => [-p[0], p[1], p[2]] as Vec3);
  for (const [a, b] of MIRROR_PAIRS) { const t = out[a]; out[a] = out[b]; out[b] = t; }
  return out;
}
export const mirrorPoint = (p: Vec3): Vec3 => [-p[0], p[1], p[2]];

/** The direction the bat travels at contact: on the ground from the pitch direction, and above or below the horizontal. */
export function batPath(v: Vec3, axis: PitchAxis): { path: number; attack: number } | null {
  const path = angleFromPitch(v, axis);
  if (path === null) return null;
  return { path, attack: Math.atan2(v[1], Math.hypot(v[0], v[2])) * DEG };
}

export const SHOT_CLASSES = ['drive', 'pull', 'cut', 'defence'] as const;
export type ShotClass = (typeof SHOT_CLASSES)[number];

/** Boundaries of the shot rule: the bat path on the ground beyond this many degrees is a pull or a cut, and slower than this is a defence. */
export const SHOT_RULE = { crossBatDegrees: 30, defenceSpeedKph: 36 };

/** The shot type from the bat's path and speed. Pull is toward the positive path angle, cut toward the negative. */
export function classifyShot(pathDegrees: number, speedKph: number): ShotClass {
  if (speedKph < SHOT_RULE.defenceSpeedKph) return 'defence';
  if (pathDegrees > SHOT_RULE.crossBatDegrees) return 'pull';
  if (pathDegrees < -SHOT_RULE.crossBatDegrees) return 'cut';
  return 'drive';
}

/** The bat counts as swinging while its hitting point moves faster than this share of its peak speed, and never below this speed, m/s. */
export const SWING_SHARE = 0.1;
export const SWING_FLOOR = 1.5;
