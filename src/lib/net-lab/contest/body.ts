// Pure. The body motion GVHMR reads from a clip (server side, after upload; never on the phone), and how it is put onto the scene's rig.
//
// GVHMR returns SMPL parameters in a gravity-aligned world: `global_orient` (T x 3 axis-angle for the pelvis), `body_pose` (T x 63, axis-angle for
// joints 1..21, each relative to its parent) and `transl` (T x 3, metres). Joints 22 and 23 (the hands) are not in body_pose and are skipped.
// This file turns those into world rotations for every SMPL joint, mirrors a left-hander into the right-hander's frame (the scene mirrors the world
// for a left-hander), and aligns the motion to the pitch through the stance the tracked pose gave. The rig file (scene3d/rig.ts) owns the SMPL-to-bone
// map and the A-pose correction, because those belong to the model.
//
// Nothing here is stored. The motion rides with the ball reading to the replay, and only for the people on the allow-list (see `gvhmrAllowed`).
import * as THREE from 'three';
import { SMPL_PARENT, type BodyMotion } from './bodyspec';
export { gvhmrAllowed, parseBodyMotion, SMPL_PARENT, type BodyMotion } from './bodyspec';

/** The SMPL pelvis joint sits this far from the root translation in the rest pose (neutral body, metres) */
export const PELVIS_REST = new THREE.Vector3(-0.0018, -0.2234, 0.0282);

/** Joint pairs that swap when the picture is mirrored */
const SWAP: Record<number, number> = { 1: 2, 2: 1, 4: 5, 5: 4, 7: 8, 8: 7, 10: 11, 11: 10, 13: 14, 14: 13, 16: 17, 17: 16, 18: 19, 19: 18, 20: 21, 21: 20, 22: 23, 23: 22 };
/** Joints that GVHMR gives a rotation for. The hands (22, 23) are skipped. */
export const DRIVEN_JOINTS = 22;

const axisAngle = (a: number[], o = 0, out = new THREE.Quaternion()): THREE.Quaternion => {
  const x = a[o], y = a[o + 1], z = a[o + 2], ang = Math.hypot(x, y, z);
  return ang < 1e-9 ? out.identity() : out.setFromAxisAngle(new THREE.Vector3(x / ang, y / ang, z / ang), ang);
};

/** World rotations of joints 0..21 at one frame, by forward kinematics down the tree */
export function globalRotations(motion: BodyMotion, frame: number): THREE.Quaternion[] {
  const out: THREE.Quaternion[] = [];
  out[0] = axisAngle(motion.globalOrient[frame]);
  for (let j = 1; j < DRIVEN_JOINTS; j++) out[j] = out[SMPL_PARENT[j]].clone().multiply(axisAngle(motion.bodyPose[frame], (j - 1) * 3));
  return out;
}

export type BodyFrame = { rot: THREE.Quaternion[]; /** the root translation, metres, in the motion's own world */ transl: THREE.Vector3; /** the bat's direction, when the motion has one */ bat?: THREE.Vector3; /** where the hands meet, from the middle of the shoulders, when the motion has it */ grip?: THREE.Vector3 };

/** The body at a time in the clip (seconds), between the two nearest frames. Outside the clip it holds the first or last frame. */
export function bodyAt(motion: BodyMotion, seconds: number): BodyFrame {
  const T = motion.transl.length, f = Math.min(T - 1, Math.max(0, seconds * motion.fps)), i = Math.min(T - 2, Math.floor(f)), k = f - i;
  const a = globalRotations(motion, i), b = globalRotations(motion, i + 1);
  const rot = a.map((q, j) => q.clone().slerp(b[j], k));
  const ta = motion.transl[i], tb = motion.transl[i + 1];
  const ba = motion.bat?.[i], bb = motion.bat?.[i + 1];
  const bat = ba && bb ? new THREE.Vector3(ba[0] + (bb[0] - ba[0]) * k, ba[1] + (bb[1] - ba[1]) * k, ba[2] + (bb[2] - ba[2]) * k).normalize() : undefined;
  const ga = motion.grip?.[i], gb = motion.grip?.[i + 1];
  const grip = ga && gb ? new THREE.Vector3(ga[0] + (gb[0] - ga[0]) * k, ga[1] + (gb[1] - ga[1]) * k, ga[2] + (gb[2] - ga[2]) * k) : undefined;
  return { rot, bat, grip, transl: new THREE.Vector3(ta[0] + (tb[0] - ta[0]) * k, ta[1] + (tb[1] - ta[1]) * k, ta[2] + (tb[2] - ta[2]) * k) };
}

/** A left-hander's motion as the right-hander's: reflect across the plane x = 0 and swap left and right */
export function mirrorFrame(f: BodyFrame): BodyFrame {
  const rot = f.rot.map((_, j) => { const q = f.rot[SWAP[j] ?? j]; return new THREE.Quaternion(q.x, -q.y, -q.z, q.w); });
  return { rot, bat: f.bat ? new THREE.Vector3(-f.bat.x, f.bat.y, f.bat.z) : undefined, grip: f.grip ? new THREE.Vector3(-f.grip.x, f.grip.y, f.grip.z) : undefined, transl: new THREE.Vector3(-f.transl.x, f.transl.y, f.transl.z) };
}

/** How tall SMPL's neutral body is, metres. The rig is scaled to it, so strides and the pelvis's height keep their proportion on a taller or shorter model. */
export const SMPL_HEIGHT_M = 1.7;
export type Align = { yaw: number; anchor: THREE.Vector3; target: { x: number; z: number }; scale: number };
const UP = new THREE.Vector3(0, 1, 0);
const HIPS_R_MINUS_L = new THREE.Vector3(-1, 0, 0);

/** The pelvis in the motion's world: root translation plus the rest offset turned by the pelvis rotation */
export const pelvisWorld = (f: BodyFrame): THREE.Vector3 => f.transl.clone().add(PELVIS_REST.clone().applyQuaternion(f.rot[0]));

/**
 * Turn and slide the motion onto the pitch: at the first frame the hips line (right hip minus left hip) must point away from the bowler, which is
 * how a right-hander stands side-on, and the pelvis must be over the middle of the stance feet. `target` is in the SCENE world (three.js metres):
 * the pelvis's horizontal position, and the horizontal direction the hips line should take.
 */
export function alignTo(first: BodyFrame, target: { pelvis: { x: number; z: number }; hips: { x: number; z: number } }, scale = 1, at: BodyFrame = first): Align {
  const h = HIPS_R_MINUS_L.clone().applyQuaternion(first.rot[0]); h.y = 0;
  const cur = h.lengthSq() < 1e-8 ? new THREE.Vector3(-1, 0, 0) : h.normalize();
  const want = new THREE.Vector3(target.hips.x, 0, target.hips.z).normalize();
  // the signed angle about +y that turns cur onto want (three.js is right-handed, y up)
  const yaw = Math.atan2(cur.z * want.x - cur.x * want.z, cur.x * want.x + cur.z * want.z);
  return { yaw, anchor: pelvisWorld(at).applyAxisAngle(UP, yaw), target: target.pelvis, scale };
}

/**
 * The motion's frame in the scene: rotations turned by the yaw, and the pelvis where GVHMR's root put it: the stance at the first frame, then every
 * move from there (the stride, the lean into the shot) scaled to the rig. Height is the rig's own scaled height above the floor; the rig then puts
 * the lower foot on the ground.
 */
export function place(f: BodyFrame, a: Align): { rot: THREE.Quaternion[]; pelvis: THREE.Vector3; bat?: THREE.Vector3; grip?: THREE.Vector3 } {
  const qy = new THREE.Quaternion().setFromAxisAngle(UP, a.yaw);
  const pr = pelvisWorld(f).applyAxisAngle(UP, a.yaw);
  const pelvis = new THREE.Vector3(a.target.x + a.scale * (pr.x - a.anchor.x), a.scale * pr.y, a.target.z + a.scale * (pr.z - a.anchor.z));
  return { rot: f.rot.map((q) => qy.clone().multiply(q)), pelvis, bat: f.bat?.clone().applyQuaternion(qy), grip: f.grip?.clone().applyQuaternion(qy).multiplyScalar(a.scale) };
}

/** The replay's ball is released at this replay second; the sequence has the ball leave the hand a moment after it starts */
export const REPLAY_RELEASE = 0.05;
/** Seconds the replay plays the batter before the ball is released (his stance and trigger movement, from the clip's first frame), when the batter is driven by a clip */
export const LEAD_IN = 1.4;

/**
 * Which second of the clip to show at a replay time. Release and impact in the clip are lined up with the replay's release and impact, so at the
 * "Impact" moment the batter is in the pose he really had when the ball met the bat or pad. The replay is slow motion, so the stretch between the
 * two is one constant rate, and the same rate carries on before the release (the stance and trigger movement) and after the impact (follow-through).
 * With only an impact frame the clip plays in real time around it; with neither, the middle of the clip is the impact.
 * The clip should start at the batter's stance: its first frame is what the lead-in opens on.
 */
export function clipTime(motion: BodyMotion, replayT: number, replayImpact: number, replayRelease = REPLAY_RELEASE): number {
  const impactFrame = motion.impactFrame ?? Math.round(motion.transl.length * 0.6);
  const imp = impactFrame / motion.fps;
  if (motion.releaseFrame == null || motion.impactFrame == null) return imp + (replayT - replayImpact);
  const rel = motion.releaseFrame / motion.fps, span = replayImpact - replayRelease;
  if (span <= 1e-6 || imp <= rel) return imp + (replayT - replayImpact);
  // before the release the lead-in plays the clip from its first frame (the stance) up to the release, in the lead-in's own time
  if (replayT < replayRelease) return rel * Math.min(1, Math.max(0, (replayT - (replayRelease - LEAD_IN)) / LEAD_IN));
  return rel + (replayT - replayRelease) * ((imp - rel) / span);
}

export type FootSamples = { L: THREE.Vector3[]; R: THREE.Vector3[] };
export type FootFix = { x: number[]; z: number[]; planted: { L: boolean[]; R: boolean[] } };

/**
 * Foot plants and the pelvis shift that holds them. `feet` are each ankle's scene position at every sample, as the body is posed from the motion; `dt` is the
 * time between samples. A foot is planted while it is low and slow for a few samples in a row (the stance, the front foot after the stride). While a
 * foot is planted the whole body is shifted so that foot stays where it landed: no sliding. With both feet down the shift is the average of the two. Between
 * plants the shift is blended, so the body never jumps. Heights are not touched here: the rig puts the lower foot on the floor at every frame, so a foot
 * cannot sink.
 */
export function lockFeet(feet: FootSamples, dt: number, opts: { lowM?: number; slowMs?: number; minRun?: number } = {}): FootFix {
  const low = opts.lowM ?? 0.07, slow = opts.slowMs ?? 0.5, minRun = opts.minRun ?? 3, n = feet.L.length;
  const floor = Math.min(...feet.L.map((p) => p.y), ...feet.R.map((p) => p.y));
  const planted = { L: new Array<boolean>(n).fill(false), R: new Array<boolean>(n).fill(false) };
  for (const side of ['L', 'R'] as const) {
    const p = feet[side], ok = p.map((v, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)];
      return v.y - floor < low && Math.hypot(b.x - a.x, b.z - a.z) / (dt * (Math.min(n - 1, i + 1) - Math.max(0, i - 1) || 1)) < slow;
    });
    let i = 0;
    while (i < n) {
      if (!ok[i]) { i++; continue; }
      let j = i; while (j < n && ok[j]) j++;
      if (j - i >= minRun) for (let k = i; k < j; k++) planted[side][k] = true;
      i = j;
    }
  }
  // the spot each planted run is held to: where the foot was when the run began
  const hold = { L: new Array<{ x: number; z: number } | null>(n).fill(null), R: new Array<{ x: number; z: number } | null>(n).fill(null) };
  for (const side of ['L', 'R'] as const) {
    let at: { x: number; z: number } | null = null;
    for (let i = 0; i < n; i++) {
      if (!planted[side][i]) { at = null; continue; }
      if (!at) at = { x: feet[side][i].x, z: feet[side][i].z };
      hold[side][i] = at;
    }
  }
  const dx = new Array<number | null>(n).fill(null), dz = new Array<number | null>(n).fill(null);
  for (let i = 0; i < n; i++) {
    const parts: { x: number; z: number }[] = [];
    for (const side of ['L', 'R'] as const) { const h = hold[side][i]; if (h) parts.push({ x: h.x - feet[side][i].x, z: h.z - feet[side][i].z }); }
    if (parts.length) { dx[i] = parts.reduce((a, b) => a + b.x, 0) / parts.length; dz[i] = parts.reduce((a, b) => a + b.z, 0) / parts.length; }
  }
  const fill = (v: (number | null)[]): number[] => {
    const out = new Array<number>(n).fill(0), known = v.map((x, i) => (x == null ? -1 : i)).filter((i) => i >= 0);
    if (!known.length) return out;
    for (let i = 0; i < n; i++) {
      if (v[i] != null) { out[i] = v[i] as number; continue; }
      const a = [...known].reverse().find((k) => k < i), b = known.find((k) => k > i);
      out[i] = a == null ? (v[b as number] as number) : b == null ? (v[a] as number) : (v[a] as number) + ((v[b] as number) - (v[a] as number)) * ((i - a) / (b - a));
    }
    return out;
  };
  return { x: fill(dx), z: fill(dz), planted };
}
