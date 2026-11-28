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

/** The bat's lean sideways from the vertical, in the plane across the pitch, degrees. */
export function batFaceTilt(handle: Vec3, toe: Vec3, axis: PitchAxis): number {
  const d = sub(toe, handle);
  // The ground direction across the pitch.
  const lat = [-axis.z, axis.x];
  return Math.atan2(d[0] * lat[0] + d[2] * lat[1], -d[1]) * DEG;
}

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
