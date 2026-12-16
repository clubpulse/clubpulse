// The fallback when GVHMR fails for a ball: that ball's own 2D pose keypoints at four moments (stance, backlift, impact, finish) become poses in the same
// SMPL form GVHMR gives, and the frames between are blended. The motion then goes through exactly the same retarget, alignment and timing as a GVHMR motion,
// so it is the same rig doing the same job, only with less to go on. It is approximate by nature: a camera behind the bowler sees each limb's direction up
// and sideways but not how far it points at or away from the lens, so every limb is taken to lie in the picture's plane. The replay says so on screen.
//
// Which way the batter faces comes from the batter's hand (a right-hander faces the picture's left from behind the bowler, a left-hander its right),
// never from a stock pose. Nothing here reads the stance, the bat or any other ball.
import * as THREE from 'three';
import { KEY_STAGES, MAX_FRAMES, type BodyMotion, type KeyName, type KeyPose, type KeyPoint } from './bodyspec';

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const DOWN = V3(0, -1, 0), UP = V3(0, 1, 0), LEFTWARD = V3(1, 0, 0), RIGHTWARD = V3(-1, 0, 0);
const MIN_C = 0.3;
/** How much each arm leans toward the middle of the body (a share of its length): both hands are on the bat, so they cannot be a shoulder's width apart */
const GRIP_IN = 0.34;

type Joint = { j: number; parent: number; rest: THREE.Vector3; from: KeyName; to: KeyName; fallback: THREE.Vector3 };
// SMPL joints whose direction comes from two keypoints. `parent` is the joint whose rotation they sit under (collars and the pelvis stay at identity).
const LIMBS: Joint[] = [
  { j: 1, parent: 0, rest: DOWN, from: 'leftHip', to: 'leftKnee', fallback: DOWN },
  { j: 2, parent: 0, rest: DOWN, from: 'rightHip', to: 'rightKnee', fallback: DOWN },
  { j: 4, parent: 1, rest: DOWN, from: 'leftKnee', to: 'leftAnkle', fallback: DOWN },
  { j: 5, parent: 2, rest: DOWN, from: 'rightKnee', to: 'rightAnkle', fallback: DOWN },
  { j: 16, parent: 9, rest: LEFTWARD, from: 'leftShoulder', to: 'leftElbow', fallback: V3(0, -1, 0.3).normalize() },
  { j: 17, parent: 9, rest: RIGHTWARD, from: 'rightShoulder', to: 'rightElbow', fallback: V3(0, -1, 0.3).normalize() },
  { j: 18, parent: 16, rest: LEFTWARD, from: 'leftElbow', to: 'leftWrist', fallback: V3(0, -0.6, 0.8).normalize() },
  { j: 19, parent: 17, rest: RIGHTWARD, from: 'rightElbow', to: 'rightWrist', fallback: V3(0, -0.6, 0.8).normalize() },
];

const smooth = (u: number) => u * u * (3 - 2 * u);
const sure = (p: KeyPoint) => p.c >= MIN_C;
const mid = (a: KeyPoint, b: KeyPoint) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** The direction from one keypoint to another in the batter's own frame (y up, z the way he faces), or the fallback when either point is unsure or the limb points at the lens */
function direction(a: KeyPoint, b: KeyPoint, face: 1 | -1, aspect: number, fallback: THREE.Vector3): THREE.Vector3 {
  if (!sure(a) || !sure(b)) return fallback.clone();
  const dx = (b.x - a.x) * aspect, dy = b.y - a.y, len = Math.hypot(dx, dy);
  return len < 0.012 ? fallback.clone() : V3(0, -dy / len, (face * dx) / len);
}

type Pose = { local: THREE.Quaternion[]; hipX: number };

/** One stage's pose: local rotations for joints 0..21 and the pelvis's place along the picture */
function poseOf(pts: Record<KeyName, KeyPoint>, face: 1 | -1, aspect: number): Pose {
  const world: THREE.Quaternion[] = Array.from({ length: 22 }, () => new THREE.Quaternion());
  const local: THREE.Quaternion[] = Array.from({ length: 22 }, () => new THREE.Quaternion());
  // the lean of the trunk, from the middle of the hips to the middle of the shoulders, shared out over the three spine joints
  const hips = mid(pts.leftHip, pts.rightHip), sh = mid(pts.leftShoulder, pts.rightShoulder);
  const trunk = direction({ ...hips, c: 1 }, { ...sh, c: sure(pts.leftShoulder) && sure(pts.rightShoulder) && sure(pts.leftHip) && sure(pts.rightHip) ? 1 : 0 }, face, aspect, UP);
  const lean = new THREE.Quaternion().setFromUnitVectors(UP, trunk), third = new THREE.Quaternion().slerp(lean, 1 / 3);
  for (const j of [3, 6, 9]) { local[j].copy(third); world[j].copy(world[j === 3 ? 0 : j - 3]).multiply(third); }
  // the collars and everything above them follow the trunk
  for (const j of [12, 13, 14, 15]) world[j].copy(world[9]);
  for (const k of LIMBS) {
    const want = direction(pts[k.from], pts[k.to], face, aspect, k.fallback);
    // the picture cannot say how far a limb points at the lens, and the batter has both hands on the bat: the arms lean in toward the middle so the hands meet on the handle
    if (k.j >= 16) { want.x += (k.rest.x > 0 ? -1 : 1) * GRIP_IN; want.normalize(); }
    const parentWorld = world[k.parent];
    // the rotation that carries the rest direction onto the wanted one in the batter's frame, then taken relative to the parent
    const target = new THREE.Quaternion().setFromUnitVectors(k.rest, want);
    world[k.j].copy(target);
    local[k.j].copy(parentWorld.clone().invert().multiply(target));
  }
  return { local, hipX: hips.x * aspect };
}

const toAxisAngle = (q: THREE.Quaternion, out: number[], o: number) => {
  const w = Math.min(1, Math.max(-1, q.w)), ang = 2 * Math.acos(Math.abs(w)), s = Math.sqrt(Math.max(0, 1 - w * w));
  if (s < 1e-6 || ang < 1e-9) { out[o] = 0; out[o + 1] = 0; out[o + 2] = 0; return; }
  const sign = w < 0 ? -1 : 1;
  out[o] = (sign * q.x / s) * ang; out[o + 1] = (sign * q.y / s) * ang; out[o + 2] = (sign * q.z / s) * ang;
};

/**
 * This ball's four key poses blended into a motion in SMPL form. Frames before the stance hold it; after the finish the finish holds.
 * Returns null when the key frames do not fit a usable clip (too short or too long).
 */
export function motionFromKeys(keys: KeyPose, hand: 'RHB' | 'LHB'): BodyMotion | null {
  const face: 1 | -1 = hand === 'RHB' ? -1 : 1;
  const stages = KEY_STAGES.map((s) => keys.stages.find((k) => k.stage === s));
  if (stages.some((s) => !s)) return null;
  const poses = stages.map((s) => poseOf(s!.pts, face, keys.aspect));
  const frames = stages.map((s) => s!.frame);
  const T = Math.max(8, frames[3] + 1);
  if (T > MAX_FRAMES || frames[2] < 1 || (keys.releaseFrame != null && keys.releaseFrame >= frames[2])) return null;
  // how far the batter moves along the picture: 0.5 m of trunk, so strides and shifts have a believable size
  const torso = stages.map((s) => { const a = mid(s!.pts.leftHip, s!.pts.rightHip), b = mid(s!.pts.leftShoulder, s!.pts.rightShoulder); return Math.hypot((a.x - b.x) * keys.aspect, a.y - b.y); }).filter((v) => v > 0.02);
  const metres = torso.length ? 0.5 / (torso.reduce((a, b) => a + b, 0) / torso.length) : 0;
  const globalOrient: number[][] = [], bodyPose: number[][] = [], transl: number[][] = [];
  const q = new THREE.Quaternion();
  for (let f = 0; f < T; f++) {
    let k = 0; while (k < 2 && f >= frames[k + 1]) k++;
    const span = frames[k + 1] - frames[k], u = f <= frames[0] ? 0 : f >= frames[3] ? 1 : span <= 0 ? 1 : smooth((f - frames[k]) / span);
    const a = f >= frames[3] ? poses[3] : poses[k], b = f >= frames[3] ? poses[3] : poses[k + 1];
    const row = new Array<number>(63).fill(0);
    for (let j = 1; j < 22; j++) { q.copy(a.local[j]).slerp(b.local[j], f <= frames[0] ? 0 : u); toAxisAngle(q, row, (j - 1) * 3); }
    const hipX = f <= frames[0] ? poses[0].hipX : a.hipX + (b.hipX - a.hipX) * u;
    globalOrient.push([0, 0, 0]); bodyPose.push(row); transl.push([0, 0, face * (hipX - poses[0].hipX) * metres]);
  }
  return { fps: keys.fps, globalOrient, bodyPose, transl, impactFrame: frames[2], releaseFrame: keys.releaseFrame, source: 'keypoints' };
}
