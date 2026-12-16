// The fallback when GVHMR fails for a ball: that ball's own 2D pose keypoints at four moments (stance, backlift, impact, finish) become poses in the same
// SMPL form GVHMR gives, and the frames between are blended. The motion then goes through exactly the same retarget, alignment, foot lock and timing as a GVHMR
// motion, so it is the same rig doing the same job with less to go on. It is approximate, and the replay says so on screen.
//
// The whole body is driven, not only the arms: both legs (stride, how far the knees bend), the hips and shoulders (how far each is turned, from how wide
// they look), the trunk's lean, the head over the ball, and the bat (from the forearms). What a camera behind the bowler cannot see directly is how far
// something goes toward or away from it. Two cues stand in for that, and both are documented assumptions: a foot that lands lower in the picture has come
// nearer the lens (a stride toward the bowler; a foot that rises in the picture has gone back), and the arms lean in toward the middle because both hands
// are on the bat. Natural limits are kept: knees only bend the way knees bend, with a slight crouch in the stance, and the feet stay flat to the ground
// with the heel just off it.
//
// Which way the batter faces comes from the batter's hand (a right-hander faces the picture's left from behind the bowler), never from a stock pose.
// Nothing here reads the stance, the bat position or any other ball.
import * as THREE from 'three';
import { KEY_STAGES, MAX_FRAMES, type BodyMotion, type KeyName, type KeyPose, type KeyPoint } from './bodyspec';

const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0), DOWN = V3(0, -1, 0), LEFTWARD = V3(1, 0, 0), RIGHTWARD = V3(-1, 0, 0);
const MIN_C = 0.3;
/** A camera about 2 m up and 12 m behind the bowler sees a stride toward it as only a small move down the picture (a 0.6 m stride is about 0.03 of the frame's height); this turns that back into metres */
const DEPTH_GAIN = 8;
/** How far the shoulders and the head lean toward the front foot, per metre of stride */
const LEAN = 0.45, HEAD_LEAN = 0.2, UPPER_ARM_M = 0.3, FOREARM_M = 0.27;
/** How far the pelvis sinks per metre between the feet: a long stride is a low one */
const SINK = 0.3;
const HIP_WIDTH_M = 0.3, SHOULDER_WIDTH_M = 0.38;
/** The least a knee is bent (radians): never past straight, always a slight crouch */
const KNEE_STANCE_MIN = 0.4;
/** Thigh and shin lengths in metres (a typical adult; the rig's own lengths only scale the result) */
const LEG_UPPER = 0.44, LEG_LOWER = 0.44;
/** The heel sits a little off the ground: weight on the balls of the feet */
const HEEL_UP = 0.1;

type Side = 'left' | 'right';
const key = (side: Side, part: 'Shoulder' | 'Elbow' | 'Wrist' | 'Hip' | 'Knee' | 'Ankle') => `${side}${part}` as KeyName;
const smooth = (u: number) => u * u * (3 - 2 * u);
const sure = (p: KeyPoint) => p.c >= MIN_C;
const mid = (a: KeyPoint, b: KeyPoint) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const Ry = (a: number) => new THREE.Quaternion().setFromAxisAngle(UP, a);
const Rx = (a: number) => new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), a);

type Pose = { local: THREE.Quaternion[]; pelvis: THREE.Quaternion; hipX: number; depth: number; bat: THREE.Vector3; grip: THREE.Vector3 };

/** A 3D vector in the batter's frame (x toward the lens for his near side, y up, z the way he faces) from picture offsets in metres plus a depth */
class Frame {
  constructor(readonly face: 1 | -1, readonly aspect: number, readonly metres: number) {}
  /** x: toward the lens is +x for a right-hander (face -1) and -x for a left-hander */
  vec(a: KeyPoint, b: KeyPoint, depthA = 0, depthB = 0): THREE.Vector3 {
    return V3(-this.face * (depthB - depthA), -(b.y - a.y) * this.metres, this.face * (b.x - a.x) * this.aspect * this.metres);
  }
}

/** Ankle depths (metres toward the lens) of one stage against the stance: lower in the picture is nearer */
const depthOf = (pts: Record<KeyName, KeyPoint>, stance: Record<KeyName, KeyPoint>, side: Side, metres: number) => {
  const a = pts[key(side, 'Ankle')], s = stance[key(side, 'Ankle')];
  return sure(a) && sure(s) ? (a.y - s.y) * metres * DEPTH_GAIN : 0;
};

/**
 * One leg by two-bone IK: the ankle goes to `target` (from the hip), the knee folds toward `pole` and never past straight, so knees bend only the way knees bend.
 * Returns the thigh and shin directions.
 */
function legIk(target: THREE.Vector3, pole: THREE.Vector3, minBend: number): { thigh: THREE.Vector3; shin: THREE.Vector3 } {
  const reach = LEG_UPPER + LEG_LOWER, D = Math.min(reach * Math.cos(minBend / 2), Math.max(0.3 * reach, target.length())), t = target.clone().normalize();
  const along = (LEG_UPPER * LEG_UPPER - LEG_LOWER * LEG_LOWER + D * D) / (2 * D), out = Math.sqrt(Math.max(0, LEG_UPPER * LEG_UPPER - along * along));
  const p = pole.clone().addScaledVector(t, -pole.dot(t)).normalize();
  const knee = t.clone().multiplyScalar(along).addScaledVector(p, out), ankle = t.clone().multiplyScalar(D);
  return { thigh: knee.clone().normalize(), shin: ankle.sub(knee).normalize() };
}

/** One arm by two-bone IK to a target relative to the shoulder, the elbow folding toward `pole`: the upper arm's and forearm's directions */
function armIk(target: THREE.Vector3, pole: THREE.Vector3): { thigh: THREE.Vector3; shin: THREE.Vector3 } {
  const reach = UPPER_ARM_M + FOREARM_M, D = Math.min(reach * 0.995, Math.max(0.15, target.length())), t = target.clone().normalize();
  const along = (UPPER_ARM_M * UPPER_ARM_M - FOREARM_M * FOREARM_M + D * D) / (2 * D), out = Math.sqrt(Math.max(0, UPPER_ARM_M * UPPER_ARM_M - along * along));
  const p = pole.clone().addScaledVector(t, -pole.dot(t)).normalize();
  const elbow = t.clone().multiplyScalar(along).addScaledVector(p, out), hand = t.clone().multiplyScalar(D);
  return { thigh: elbow.clone().normalize(), shin: hand.sub(elbow).normalize() };
}

/** One stage's pose: local rotations for joints 0..21, where the pelvis moves along the picture and toward the lens, and the bat's direction */
function poseOf(pts: Record<KeyName, KeyPoint>, stance: Record<KeyName, KeyPoint>, F: Frame, armSign: number): Pose {
  const world: THREE.Quaternion[] = Array.from({ length: 22 }, () => new THREE.Quaternion());
  const local: THREE.Quaternion[] = Array.from({ length: 22 }, () => new THREE.Quaternion());
  const hips = mid(pts.leftHip, pts.rightHip), sh = mid(pts.leftShoulder, pts.rightShoulder);
  // how far the hips and the shoulders are turned: side-on they look narrow, turned toward the lens they open to their full width. Which way is the sign of the gap.
  const turn = (a: KeyPoint, b: KeyPoint, width: number) => {
    if (!sure(a) || !sure(b)) return 0;
    return Math.asin(Math.max(-0.92, Math.min(0.92, (F.face * (b.x - a.x) * F.aspect * F.metres) / width)));
  };
  const dp = { left: depthOf(pts, stance, 'left', F.metres), right: depthOf(pts, stance, 'right', F.metres) };
  // the trunk goes over the front foot: a stride toward the bowler leans the shoulders that way and puts the head a little further, a foot that went back leans him back
  const lean = LEAN * 0.5 * (dp.left + dp.right), headLean = HEAD_LEAN * 0.5 * (dp.left + dp.right);
  const thetaH = turn(pts.leftHip, pts.rightHip, HIP_WIDTH_M), thetaS = turn(pts.leftShoulder, pts.rightShoulder, SHOULDER_WIDTH_M);
  world[0].copy(Ry(thetaH));
  // trunk: the lean from the middle of the hips to the middle of the shoulders, with the shoulders' own turn; spine joints share the way from the pelvis to there
  const trunk = sure(pts.leftHip) && sure(pts.rightHip) && sure(pts.leftShoulder) && sure(pts.rightShoulder) ? F.vec({ ...hips, c: 1 }, { ...sh, c: 1 }, 0, lean).normalize() : UP.clone();
  const w9 = new THREE.Quaternion().setFromUnitVectors(UP, trunk).multiply(Ry(thetaS));
  world[3].copy(world[0]).slerp(w9, 1 / 3); world[6].copy(world[0]).slerp(w9, 2 / 3); world[9].copy(w9);
  // the head over the ball: from the shoulders to the nose
  const headDir = sure(pts.nose) && sure(pts.leftShoulder) && sure(pts.rightShoulder) ? F.vec({ ...sh, c: 1 }, pts.nose, lean, lean + headLean).normalize() : UP.clone();
  const w15 = new THREE.Quaternion().setFromUnitVectors(UP, headDir);
  world[12].copy(w9).slerp(w15, 0.5); world[13].copy(w9); world[14].copy(w9); world[15].copy(w15);
  for (const [j, p] of [[3, 0], [6, 3], [9, 6], [12, 9], [13, 9], [14, 9], [15, 12]] as const) local[j].copy(world[p]).invert().multiply(world[j]);
  // the legs: how far each foot has gone toward or away from the lens, from how low its ankle lands in the picture, measured from the pelvis (which carries the average
  // of the two). Both feet stay on the floor: the hips sink as the stride lengthens, which is what a drive looks like, and the knees fold forward over the toes.
  const minFlex = KNEE_STANCE_MIN, avg = 0.5 * (dp.left + dp.right);
  const toeOff = (side: Side) => {
    const h = pts[key(side, 'Hip')], a = pts[key(side, 'Ankle')], sh0 = stance[key(side, 'Hip')], sa0 = stance[key(side, 'Ankle')];
    return sure(h) && sure(a) && sure(sh0) && sure(sa0) ? F.face * ((a.x - h.x) - (sa0.x - sh0.x)) * F.aspect * F.metres : 0;
  };
  const legReach = LEG_UPPER + LEG_LOWER, stand = Math.cos(KNEE_STANCE_MIN / 2) * legReach * 0.99;
  const spread = (side: Side) => dp[side] - avg;
  // the pelvis height both feet share: as high as the stance, lowered only as far as the stride needs
  const hipH = Math.min(stand - SINK * Math.abs(dp.left - dp.right), ...(['left', 'right'] as const).map((sd) => Math.sqrt(Math.max(0.05, (Math.cos(minFlex / 2) * legReach) ** 2 - spread(sd) ** 2 - toeOff(sd) ** 2))));
  for (const [side, hipJ, kneeJ, ankleJ] of [['left', 1, 4, 7], ['right', 2, 5, 8]] as const) {
    const x = spread(side), z = toeOff(side), target = V3(-F.face * x, -hipH, z);
    const { thigh, shin } = legIk(target, V3(-F.face * Math.sign(x) * 0.5, 0, 1), minFlex);
    world[hipJ].setFromUnitVectors(DOWN, thigh); local[hipJ].copy(world[0]).invert().multiply(world[hipJ]);
    world[kneeJ].setFromUnitVectors(DOWN, shin); local[kneeJ].copy(world[hipJ]).invert().multiply(world[kneeJ]);
    // the foot lies flat, pointing the way he faces, with the heel a little up; it does not tilt with the shin
    world[ankleJ].copy(Rx(HEEL_UP)); local[ankleJ].copy(world[kneeJ]).invert().multiply(world[ankleJ]);
  }
  // the arms: both hands are on the bat, so they meet at one grip. The grip is where the two wrists look to be (with the depth cue for an arm that looks short), and each
  // arm reaches it from its own shoulder by two-bone IK with the elbow down and out. The bat's direction is taken from the forearms as seen.
  const sides = [['left', 16, 18, 1], ['right', 17, 19, -1]] as const;
  const raw = sides.map(([side, , , sx]) => {
    const sp = pts[key(side, 'Shoulder')], e = pts[key(side, 'Elbow')], w = pts[key(side, 'Wrist')];
    // how much further the segment is foreshortened than it was in the stance is how far it has gone toward or away from the lens
    const reach = (a: KeyPoint, b: KeyPoint, len: number, a0: KeyPoint, b0: KeyPoint) => {
      const flat = (p: KeyPoint, q: KeyPoint) => Math.sqrt(Math.max(0, len * len - ((q.x - p.x) * F.aspect * F.metres) ** 2 - ((q.y - p.y) * F.metres) ** 2));
      return armSign * Math.max(0, flat(a, b) - flat(a0, b0)) * 0.9;
    };
    const dE = lean + (sure(sp) && sure(e) ? reach(sp, e, UPPER_ARM_M, stance[key(side, 'Shoulder')], stance[key(side, 'Elbow')]) : 0), dW = dE + (sure(e) && sure(w) ? reach(e, w, FOREARM_M, stance[key(side, 'Elbow')], stance[key(side, 'Wrist')]) : 0);
    const up = sure(sp) && sure(e) ? F.vec(sp, e, lean, dE).normalize() : V3(0, -1, 0.3).normalize();
    const lo = sure(e) && sure(w) ? F.vec(e, w, dE, dW).normalize() : V3(0, -0.6, 0.8).normalize();
    const S = V3(sx * SHOULDER_WIDTH_M / 2, 0, 0).applyQuaternion(world[9]);
    return { S, lo, hand: S.clone().addScaledVector(up, UPPER_ARM_M).addScaledVector(lo, FOREARM_M) };
  });
  const bat = raw[0].lo.clone().add(raw[1].lo).normalize(), grip = raw[0].hand.clone().add(raw[1].hand).multiplyScalar(0.5);
  // both arms must reach the grip: if the hands look further apart than the arms allow, the grip comes in toward the front of the chest
  const limit = (UPPER_ARM_M + FOREARM_M) * 0.93, home = V3(0, -0.36, 0.3);
  for (let k = 0; k < 24 && Math.max(grip.distanceTo(raw[0].S), grip.distanceTo(raw[1].S)) > limit; k++) grip.lerp(home, 0.12);
  sides.forEach(([, shJ, elJ, sx], i) => {
    // the top hand (the left, nearer the bowler) a little up the handle, the bottom hand a little down it
    const t = grip.clone().addScaledVector(bat, i === 0 ? 0.06 : -0.06).sub(raw[i].S);
    const { thigh: upper, shin: lower } = armIk(t, V3(sx * 0.6, -1, -0.2));
    const rest = sx > 0 ? LEFTWARD : RIGHTWARD;
    world[shJ].setFromUnitVectors(rest, upper); local[shJ].copy(world[9]).invert().multiply(world[shJ]);
    world[elJ].setFromUnitVectors(rest, lower); local[elJ].copy(world[shJ]).invert().multiply(world[elJ]);
  });
  return { local, pelvis: world[0].clone(), hipX: hips.x * F.aspect, depth: 0.5 * (dp.left + dp.right), bat, grip };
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
  const frames = stages.map((s) => s!.frame);
  const T = Math.max(8, frames[3] + 1);
  if (T > MAX_FRAMES || frames[2] < 1 || (keys.releaseFrame != null && keys.releaseFrame >= frames[2])) return null;
  // how far the batter moves: 0.5 m of trunk, so strides and shifts have a believable size
  const torso = stages.map((s) => { const a = mid(s!.pts.leftHip, s!.pts.rightHip), b = mid(s!.pts.leftShoulder, s!.pts.rightShoulder); return Math.hypot((a.x - b.x) * keys.aspect, a.y - b.y); }).filter((v) => v > 0.02);
  const metres = torso.length ? 0.5 / (torso.reduce((a, b) => a + b, 0) / torso.length) : 0;
  const F = new Frame(face, keys.aspect, metres), stance = stages[0]!.pts;
  const poses = stages.map((s, i) => poseOf(s!.pts, stance, F, [0, -1, 1, 0.6][i]));
  const globalOrient: number[][] = [], bodyPose: number[][] = [], transl: number[][] = [], bat: number[][] = [], grips: number[][] = [];
  const q = new THREE.Quaternion();
  for (let f = 0; f < T; f++) {
    let k = 0; while (k < 2 && f >= frames[k + 1]) k++;
    const span = frames[k + 1] - frames[k], u = f <= frames[0] ? 0 : f >= frames[3] ? 1 : span <= 0 ? 1 : smooth((f - frames[k]) / span);
    const a = f >= frames[3] ? poses[3] : poses[k], b = f >= frames[3] ? poses[3] : poses[k + 1];
    const row = new Array<number>(63).fill(0);
    for (let j = 1; j < 22; j++) { q.copy(a.local[j]).slerp(b.local[j], f <= frames[0] ? 0 : u); toAxisAngle(q, row, (j - 1) * 3); }
    // the pelvis's own turn is the global orientation; it changes with the pose like any joint
    const g = [0, 0, 0]; toAxisAngle(a.pelvis.clone().slerp(b.pelvis, f <= frames[0] ? 0 : u), g, 0);
    const hipX = f <= frames[0] ? poses[0].hipX : a.hipX + (b.hipX - a.hipX) * u;
    const dep = f <= frames[0] ? poses[0].depth : a.depth + (b.depth - a.depth) * u;
    globalOrient.push(g); bodyPose.push(row);
    transl.push([-face * (dep - poses[0].depth), 0, face * (hipX - poses[0].hipX) * metres]);
    const bd = a.bat.clone().lerp(b.bat, f <= frames[0] ? 0 : u).normalize(); bat.push([bd.x, bd.y, bd.z]);
    const gd = a.grip.clone().lerp(b.grip, f <= frames[0] ? 0 : u); grips.push([gd.x, gd.y, gd.z]);
  }
  return { fps: keys.fps, globalOrient, bodyPose, transl, impactFrame: frames[2], releaseFrame: keys.releaseFrame, source: 'keypoints', bat, grip: grips };
}
