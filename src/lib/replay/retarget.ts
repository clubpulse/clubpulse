// Pure. Presentation-only retargeting: where a rigged human's pelvis, feet, hands, knees, elbows, head and bat should be so that it stands where the
// existing 33-point pose stands. It READS a pose and returns new numbers; it never changes the pose, its joints, its timing or any measurement.
// Anything the pose does not carry (finger positions, face, the exact bat) is not invented: the bat follows `batFor` (the forearms), the
// hands are the wrists, and the rig's two-bone solve places the elbows and knees towards the pose's own elbow and knee landmarks.
// Player frame, as `figureSequence` returns: metres, y up, hips over the origin, +z towards the bowler. Nothing here touches three.js.

import { batFor, type Pose } from './figure';
import type { V3 } from './ground';

const sub = (a: V3, b: V3): V3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const mid = (a: V3, b: V3): V3 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 });
const dot = (a: V3, b: V3) => a.x * b.x + a.y * b.y + a.z * b.z;
const len = (a: V3) => Math.hypot(a.x, a.y, a.z);
const norm = (a: V3, fallback: V3): V3 => { const l = len(a); return l < 1e-6 ? fallback : { x: a.x / l, y: a.y / l, z: a.z / l }; };
const level = (a: V3, fallback: V3): V3 => norm({ x: a.x, y: 0, z: a.z }, fallback);
/** left x up = forward for a body whose left is `left` (right-handed, y up): forward = cross(left, up) */
const crossUp = (left: V3): V3 => ({ x: -left.z, y: 0, z: left.x });

export type Foot = { p: V3; dir: V3 };
export type RigTarget = {
  pelvis: V3; pelvisFwd: V3; chestFwd: V3;
  /** forward lean of the trunk, radians, from the pose's own spine */
  lean: number;
  headDir: V3;
  footL: Foot; footR: Foot; handL: V3; handR: V3;
  kneeL: V3; kneeR: V3; elbowL: V3; elbowR: V3;
  bat: { grip: V3; toe: V3; face: V3 };
  /** standing height the pose implies, metres (head to lowest foot over 0.93) */
  height: number;
  /** true when the pose's own left/right came out the wrong way round for the way the feet point, and the sides were swapped to match */
  swapped: boolean;
};

const FORWARD: V3 = { x: 0, y: 0, z: 1 };

export function standingHeight(pose: Pose): number {
  const head = Math.max(pose[0].y, pose[7].y, pose[8].y);
  const feet = Math.min(pose[27].y, pose[28].y, pose[29].y, pose[30].y, pose[31].y, pose[32].y);
  return (head - feet) / 0.93;
}

/** Head direction for the rig: the nose from the ears. When the nose sits almost on the ears (a face turned straight at, or away from, the camera, or points that
 *  have collapsed) the direction is not reliable, so the head follows the body's front; and the pitch is held within +-35 degrees, as a rendering limit only. */
export function headDirection(pose: Pose, earsMid: V3, bodyFwd: V3): V3 {
  const d = sub(pose[0], earsMid);
  const horizontal = Math.hypot(d.x, d.z);
  if (horizontal < 0.03) return bodyFwd;
  const pitch = Math.max(-Math.sin(Math.PI * 35 / 180), Math.min(Math.sin(Math.PI * 35 / 180), d.y / Math.max(len(d), 1e-6)));
  const h = Math.sqrt(1 - pitch * pitch);
  return { x: (d.x / horizontal) * h, y: pitch, z: (d.z / horizontal) * h };
}

export function retargetPose(pose: Pose): RigTarget {
  const hips = mid(pose[23], pose[24]);
  const earsMid = mid(pose[7], pose[8]);
  // the pose's own left is landmark 23 / 11; facing is the body's front for that left
  let pelvisFwd = norm(crossUp(level(sub(pose[23], pose[24]), { x: 1, y: 0, z: 0 })), FORWARD);
  let chestFwd = norm(crossUp(level(sub(pose[11], pose[12]), { x: 1, y: 0, z: 0 })), pelvisFwd);
  // the toes lead the heels: if the sides came out the wrong way round, the pose is mirrored and the two sides are swapped, not the pose changed
  const toeDir = level(sub(mid(pose[31], pose[32]), mid(pose[29], pose[30])), pelvisFwd);
  const swapped = dot(pelvisFwd, toeDir) < -0.2;
  const L = swapped ? { hip: 24, sh: 12, el: 14, wr: 16, kn: 26, an: 28, heel: 30, toe: 32 } : { hip: 23, sh: 11, el: 13, wr: 15, kn: 25, an: 27, heel: 29, toe: 31 };
  const R = swapped ? { hip: 23, sh: 11, el: 13, wr: 15, kn: 25, an: 27, heel: 29, toe: 31 } : { hip: 24, sh: 12, el: 14, wr: 16, kn: 26, an: 28, heel: 30, toe: 32 };
  if (swapped) { pelvisFwd = { x: -pelvisFwd.x, y: 0, z: -pelvisFwd.z }; chestFwd = { x: -chestFwd.x, y: 0, z: -chestFwd.z }; }
  const shoulders = mid(pose[11], pose[12]);
  const spine = sub(shoulders, hips);
  const lean = Math.atan2(dot({ x: spine.x, y: 0, z: spine.z }, chestFwd), Math.max(spine.y, 1e-3));
  const foot = (s: typeof L): Foot => ({ p: pose[s.an], dir: level(sub(pose[s.toe], pose[s.heel]), pelvisFwd) });
  const bat = batFor(pose);
  return {
    pelvis: hips, pelvisFwd, chestFwd, lean: Math.max(-0.6, Math.min(0.9, lean)),
    headDir: headDirection(pose, earsMid, pelvisFwd),
    footL: foot(L), footR: foot(R), handL: pose[L.wr], handR: pose[R.wr],
    kneeL: pose[L.kn], kneeR: pose[R.kn], elbowL: pose[L.el], elbowR: pose[R.el],
    bat: { grip: bat.handle, toe: bat.toe, face: FORWARD },
    height: standingHeight(pose), swapped,
  };
}

/** For the preservation check: how far each rig joint ended up from the supported landmark it was asked to follow, metres. Pure arithmetic on two point sets. */
export function landmarkError(pairs: Array<[V3, V3]>): { mean: number; max: number } {
  if (!pairs.length) return { mean: 0, max: 0 };
  const d = pairs.map(([a, b]) => len(sub(a, b)));
  return { mean: d.reduce((s, x) => s + x, 0) / d.length, max: Math.max(...d) };
}
