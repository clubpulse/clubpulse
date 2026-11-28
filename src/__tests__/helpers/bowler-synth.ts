/**
 * A made-up bowler for tests. Poses are built from joint angles and lengths chosen here, so the true
 * value of every measure is known. Nothing in this file comes from video of a real player, a broadcast
 * or any other recording.
 */
import { featureSeries } from '../../lib/action-change/metrics';
import type { Hand, PoseClip, PoseFrame, Vec3 } from '@/lib/action-change/types';

export type Action = {
  hand: Hand;
  /** Wrist distance from the trunk line in the run-up, in shoulder widths. */
  armWidth: number;
  /** Hip-shoulder separation at back-foot contact, degrees. */
  sepBack: number;
  /** Extra shoulder wind-back between back-foot and front-foot contact, degrees. */
  counterRot: number;
  /** Front knee angle at front-foot contact and at release, degrees. */
  kneeF: number;
  kneeR: number;
  /** Trunk lean away from the bowling arm at release, degrees. */
  sideBend: number;
  /** Length of the straight bowling arm, metres. It sets the release height. */
  armReach: number;
  /** Run-up speed, metres per second. */
  approach: number;
  /** Shoulder turn at back-foot contact, degrees from chest-on. */
  alignB: number;
};

export const BASE_ACTION: Action = {
  hand: 'right', armWidth: 0.55, sepBack: 25, counterRot: 10, kneeF: 150, kneeR: 155, sideBend: 12, armReach: 0.6, approach: 5.5, alignB: 60,
};

export type SynthOptions = {
  fps?: number;
  seed?: number;
  /** Landmark noise, metres, one sigma. */
  noise?: number;
  /** Scales the natural clip-to-clip variation (1 is a steady bowler, 0 is a robot). */
  variation?: number;
  coverage?: number;
  /** Replaces the all-measured quality string. */
  quality?: string;
  withHipTrack?: boolean;
  /**
   * Where the camera is, as the angle between the delivery direction and the picture: 0 is square on to the
   * pitch (side-on), 90 is looking straight down it (behind or front-on). Landmarks are returned in the camera's
   * frame, like a pose model's world landmarks, so the depth axis is z.
   */
  yaw?: number;
  /** Depth noise as a multiple of the in-picture noise. A single-camera pose model is much worse in depth. */
  depthNoiseRatio?: number;
  /** 0 to 1: motion blur. Fast joints get extra noise in proportion to their speed. */
  blur?: number;
  /** The pose model's overall size error, as a multiplier on every coordinate (1.03 is 3% big). */
  modelScale?: number;
  /** Mark the frames around these events low-confidence, and add noise there. */
  /** 0 to 1: how far past a frame the contacts and release fall. */
  eventPhase?: number;
  occlude?: ('backFootContact' | 'frontFootContact' | 'release')[];
  speed?: { kph: number; low: number; high: number; confidence: 'high' | 'medium' | 'low' | 'none' };
};

export type Truth = {
  action: Action;
  frames: { backFootContact: number; frontFootContact: number; release: number };
  releaseHeight: number;
  /** Distance between the ankles on the ground plane at front-foot contact, metres. */
  strideLength: number;
  /** Apparent pitch and crease lengths in the picture, as a camera calibration from the stumps would give. */
  pitchPx: number;
  creasePx: number;
  metresPerPx: number;
  /**
   * The true value of every bowling metric, in the unit the accuracy targets use, read from the noise-free
   * skeleton at the exact (between-frame) event times. Release is the top of the bowling wrist.
   */
  metrics: Record<string, number>;
  /** Event times in frames, not rounded. */
  eventFrames: { backFootContact: number; frontFootContact: number; release: number };
};

export const PITCH_METRES = 20.12;
export const CREASE_METRES = 2.64;

export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return { next, gauss };
}

const RAD = Math.PI / 180;
export const smooth = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); };
/** Smooth path through (time, value) nodes. */
export function path(t: number, nodes: [number, number][]): number {
  if (t <= nodes[0][0]) return nodes[0][1];
  for (let i = 1; i < nodes.length; i++) {
    if (t <= nodes[i][0]) {
      const [t0, v0] = nodes[i - 1];
      const [t1, v1] = nodes[i];
      return v0 + (v1 - v0) * smooth((t - t0) / (t1 - t0));
    }
  }
  return nodes[nodes.length - 1][1];
}

export const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul3 = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const norm3 = (a: Vec3): Vec3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const forward = (psi: number): Vec3 => [Math.sin(psi), 0, Math.cos(psi)];
const right = (psi: number): Vec3 => [-Math.cos(psi), 0, Math.sin(psi)];

const THIGH = 0.5;
const HIP_W = 0.3;
const SHOULDER_W = 0.4;
const TRUNK = 0.5;
const ANKLE_UP = 0.08;
const STRIDE = { front: 0.35, release: 0.05 };
const LAT = { front: -0.1, back: 0.15 };

function vary(action: Action, r: ReturnType<typeof rng>, scale: number): Action {
  const g = (sd: number) => r.gauss() * sd * scale;
  return {
    ...action,
    armWidth: action.armWidth + g(0.025),
    sepBack: action.sepBack + g(2),
    counterRot: action.counterRot + g(2),
    kneeF: action.kneeF + g(2),
    kneeR: action.kneeR + g(2),
    sideBend: action.sideBend + g(1.2),
    armReach: action.armReach + g(0.01),
    approach: action.approach + g(0.15),
    alignB: action.alignB + g(2),
  };
}

export function makeClip(partial: Partial<Action> = {}, options: SynthOptions = {}): { clip: PoseClip; truth: Truth } {
  const fps = options.fps ?? 30;
  const r = rng(options.seed ?? 1);
  const action = vary({ ...BASE_ACTION, ...partial }, r, options.variation ?? 1);
  const noise = options.noise ?? 0.01;
  const hand = action.hand;
  const sigma = hand === 'right' ? 1 : -1; // +1 when the bowling arm is on the player's right

  const grid = (t: number) => Math.round(t * fps) / fps;
  // Events can fall between frames, as they do in real video: eventPhase is how far past a frame, in frames.
  const phase = (options.eventPhase ?? 0) / fps;
  const tB = grid(1.6) + phase;
  const tF = grid(tB - phase + 0.12) + phase;
  const tR = grid(tF - phase + 0.1) + phase;
  const tEnd = grid(tR + 0.6);
  const n = Math.round(tEnd * fps) + 1;
  const cycle = 3.6 / action.approach;
  const gatherStart = tB - 0.3;

  const psiS = (t: number) => path(t, [[gatherStart, 0], [tB, action.alignB], [tF, action.alignB + action.counterRot], [tR, 10], [tEnd, 0]]) * RAD;
  const psiP = (t: number) => path(t, [[gatherStart, 0], [tB, action.alignB - action.sepBack], [tF, 20], [tR, 5], [tEnd, 0]]) * RAD;
  const alpha = (t: number) => path(t, [[gatherStart, 8], [tB, 10], [tR, 25], [tEnd, 15]]) * RAD;
  const bend = (t: number) => path(t, [[tB, 3], [tF, 5], [tR, action.sideBend], [tEnd, 5]]) * RAD;

  // Front (non-bowling side) foot, back (bowling side) foot: height above the ground and forward position.
  const runW = (t: number) => 1 - smooth((t - (tB - 0.5)) / 0.2);
  const lift = (t: number, front: boolean) => {
    const phase = front ? 0 : Math.PI;
    const run = 0.2 * Math.max(0, Math.sin((2 * Math.PI * t) / cycle + phase));
    const gather = front
      ? (t < tB - 0.2 ? 0 : t < tB ? 0.35 * smooth((t - (tB - 0.2)) / 0.2) : t < tF ? 0.35 * (1 - (t - tB) / (tF - tB)) : t < tR + 0.35 ? 0 : 0.2 * smooth((t - (tR + 0.35)) / 0.2))
      : (t < tB - 0.3 ? 0 : t < tB ? 0.25 * (1 - (t - (tB - 0.3)) / 0.3) : t < tR + 0.05 ? 0 : 0.3 * smooth((t - (tR + 0.05)) / 0.25));
    const w = runW(t);
    return run * w + gather * (1 - w);
  };
  const frontZ = (t: number) => (t < tB - 0.5 ? 0.3 * Math.sin((2 * Math.PI * t) / cycle) : path(t, [[tB - 0.5, 0.0], [tB - 0.3, -0.1], [tB, 0.3], [tF, STRIDE.front], [tR, STRIDE.release], [tEnd, -0.5]]));
  const backZ = (t: number) => (t < tB - 0.5 ? 0.3 * Math.sin((2 * Math.PI * t) / cycle + Math.PI) : t < tB ? path(t, [[tB - 0.5, 0.0], [tB, -0.2]]) : -0.2 - 2.0 * Math.min(t - tB, tR + 0.05 - tB) + (t > tR + 0.05 ? 1.5 * smooth((t - (tR + 0.05)) / 0.3) : 0));

  // Hip height. At front-foot contact and release it is solved so the front knee has exactly the chosen angle.
  const legAt = (kappa: number) => THIGH * Math.sqrt(2 - 2 * Math.cos(kappa * RAD));
  const frontHipJoint = (t: number): Vec3 => mul3(right(psiP(t)), (-sigma * HIP_W) / 2 * -1 * -1);
  void frontHipJoint;
  const solveH = (t: number, kappa: number, z: number) => {
    const rp = right(psiP(t));
    // The front leg is on the side opposite the bowling arm.
    const hip = mul3(rp, (-sigma * HIP_W) / 2);
    const dx = LAT.front - hip[0];
    const dz = z - hip[2];
    return ANKLE_UP + Math.sqrt(Math.max(0.01, legAt(kappa) ** 2 - dx * dx - dz * dz));
  };
  const hF = solveH(tF, action.kneeF, STRIDE.front);
  const hR = solveH(tR, action.kneeR, STRIDE.release);
  const bounce = (t: number) => 0.025 * Math.sin((2 * Math.PI * t) / (cycle / 2)) * runW(t);
  const hipHeight = (t: number) => path(t, [[0, 0.92], [tB, 0.92], [tF, hF], [tR, hR], [tEnd, 0.9]]) + bounce(t);

  const reach = action.armReach;
  // The arm comes over at its fastest at release and slows after it, so it passes vertical at speed. (No easing at the keyframes.)
  const armAngle = (t: number) => (t < tB ? 15 : t < tR ? 25 + (155 * (t - tB)) / (tR - tB) : 180 + (120 * (t - tR)) / (tEnd - tR)) * RAD;

  const leg = (hip: Vec3, ankle: Vec3, fwd: Vec3): Vec3 => {
    const d = Math.min(0.999, Math.hypot(...sub3(ankle, hip)));
    const m = mul3(add3(hip, ankle), 0.5);
    const axis = norm3(sub3(ankle, hip));
    const dotF = fwd[0] * axis[0] + fwd[1] * axis[1] + fwd[2] * axis[2];
    const bendDir = norm3(sub3(fwd, mul3(axis, dotF)));
    return add3(m, mul3(bendDir, Math.sqrt(Math.max(0, THIGH * THIGH - (d / 2) ** 2))));
  };

  const frames: PoseFrame[] = [];
  const times: number[] = [];
  const clean: PoseFrame[] = [];
  const hipPx: { x: number; y: number }[] = [];
  const yaw = ((options.yaw ?? 0) * Math.PI) / 180;
  const depthRatio = options.depthNoiseRatio ?? 1;
  const blur = options.blur ?? 0;
  const modelScale = options.modelScale ?? 1;
  const viewClean: Vec3[][] = [];
  const lowFrames = new Set<number>();
  const trunkPx: number[] = [];
  const PX_PER_M = 220;
  const build = (t: number): PoseFrame => {
    const pp = psiP(t);
    const ps = psiS(t);
    const rp = right(pp);
    const fp = forward(pp);
    const rs = right(ps);
    const fs = forward(ps);
    const H = hipHeight(t);
    const sideRight = (hand === 'right' ? -1 : 1) * bend(t); // lean toward the player's right
    const trunk = mul3(norm3([0, 1, 0].map((v, k) => v + fp[k] * Math.tan(alpha(t)) + rp[k] * Math.tan(sideRight)) as Vec3), TRUNK);
    const lHip = mul3(rp, -HIP_W / 2);
    const rHip = mul3(rp, HIP_W / 2);
    const lSh = add3(trunk, mul3(rs, -SHOULDER_W / 2));
    const rSh = add3(trunk, mul3(rs, SHOULDER_W / 2));
    const bowlSh = sigma > 0 ? rSh : lSh;
    const otherSh = sigma > 0 ? lSh : rSh;

    // Wrists. In the run-up they hang at the chosen width and swing a little; at delivery the bowling arm goes over the top.
    const lateral = (action.armWidth - 0.5) * SHOULDER_W;
    const swing = 0.15 * Math.sin((2 * Math.PI * t) / cycle);
    const runUpWrist = (sh: Vec3, side: number, dir: number): Vec3 => add3(add3(sh, mul3(rs, side * lateral)), [fs[0] * swing * dir, -0.5, fs[2] * swing * dir]);
    const theta = armAngle(t);
    const overhead = add3(bowlSh, mul3(add3(mul3(fs, Math.sin(theta)), [0, -Math.cos(theta), 0]), reach));
    const bowlRun = runUpWrist(bowlSh, sigma, 1);
    const w = smooth((t - (tB - 0.05)) / 0.1);
    const bowlWrist = t < tB - 0.05 ? bowlRun : t < tB + 0.05 ? add3(mul3(bowlRun, 1 - w), mul3(overhead, w)) : overhead;
    const otherRun = runUpWrist(otherSh, -sigma, -1);
    const otherWrist = t < tB - 0.3 ? otherRun : add3(otherRun, mul3(add3(mul3(fs, 0.4), [0, 0.5, 0]), smooth((t - (tB - 0.3)) / 0.3) * (1 - smooth((t - tF) / 0.2))));

    const frontLift = lift(t, true);
    const backLift = lift(t, false);
    const frontAnkle: Vec3 = [LAT.front, -H + ANKLE_UP + frontLift, frontZ(t)];
    const backAnkle: Vec3 = [LAT.back, -H + ANKLE_UP + backLift, backZ(t)];
    const frontHip = sigma > 0 ? lHip : rHip;
    const backHip = sigma > 0 ? rHip : lHip;
    const frontKnee = leg(frontHip, frontAnkle, fp);
    const backKnee = leg(backHip, backAnkle, fp);

    const f: PoseFrame = new Array(33).fill(null).map(() => [0, 0, 0] as Vec3);
    const head = add3(trunk, [0, 0.25, 0]);
    for (let k = 0; k <= 10; k++) f[k] = head;
    f[11] = lSh; f[12] = rSh;
    const lWrist = sigma > 0 ? otherWrist : bowlWrist;
    const rWrist = sigma > 0 ? bowlWrist : otherWrist;
    f[13] = mul3(add3(lSh, lWrist), 0.5); f[14] = mul3(add3(rSh, rWrist), 0.5);
    f[15] = lWrist; f[16] = rWrist;
    f[17] = lWrist; f[18] = rWrist; f[19] = lWrist; f[20] = rWrist; f[21] = lWrist; f[22] = rWrist;
    f[23] = lHip; f[24] = rHip;
    const lKnee = sigma > 0 ? frontKnee : backKnee;
    const rKnee = sigma > 0 ? backKnee : frontKnee;
    const lAnkle = sigma > 0 ? frontAnkle : backAnkle;
    const rAnkle = sigma > 0 ? backAnkle : frontAnkle;
    f[25] = lKnee; f[26] = rKnee; f[27] = lAnkle; f[28] = rAnkle;
    f[29] = add3(lAnkle, [0, -ANKLE_UP, 0]); f[30] = add3(rAnkle, [0, -ANKLE_UP, 0]);
    f[31] = add3(lAnkle, [0, -ANKLE_UP, 0.15]); f[32] = add3(rAnkle, [0, -ANKLE_UP, 0.15]);
    return f;
  };
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    times.push(t);
    const f = build(t);
    clean.push(f);
    // Into the camera's frame: image x across the picture, y up, z away from the lens.
    const view = f.map((p) => [Math.cos(yaw) * p[2] - Math.sin(yaw) * p[0], p[1], Math.sin(yaw) * p[2] + Math.cos(yaw) * p[0]] as Vec3);
    const previous = viewClean[i - 1] ?? view;
    const next = i + 1 < n ? undefined : view;
    void next;
    viewClean.push(view);
    const occluded = (options.occlude ?? []).some((e) => Math.abs(i - Math.round({ backFootContact: tB, frontFootContact: tF, release: tR }[e] * fps)) <= 3);
    if (occluded) lowFrames.add(i);
    frames.push(view.map((p, k) => {
      const speed = Math.hypot(p[0] - previous[k][0], p[1] - previous[k][1], p[2] - previous[k][2]) * fps;
      const extra = (blur * speed * 0.02) + (occluded ? 0.03 : 0);
      const sxy = noise + extra;
      return [p[0] * modelScale + r.gauss() * sxy, p[1] * modelScale + r.gauss() * sxy, p[2] * modelScale + r.gauss() * (sxy * depthRatio)] as Vec3;
    }));

    hipPx.push({ x: 100 + Math.cos(yaw) * action.approach * Math.min(t, gatherStart + 0.5) * PX_PER_M + r.gauss(), y: 400 + r.gauss() });
    trunkPx.push(TRUNK * PX_PER_M + r.gauss());
  }

  const rIndex = Math.round(tR * fps);
  const rClean = build(tR);
  const fClean = build(tF);
  const ground = Math.min(rClean[27][1], rClean[28][1], rClean[29][1], rClean[30][1], rClean[31][1], rClean[32][1]);
  const wrist = hand === 'right' ? rClean[16] : rClean[15];

  // Release is the moment the bowling arm is vertical, which the generator sets at tR.
  const tPeak = tR;
  const at = (t: number) => featureSeries([build(t)], hand);
  const aF = at(tF).series, aR = at(tPeak).series, aB = at(tB).series;
  const runUp = featureSeries(clean.slice(0, Math.max(1, Math.round((tB - 0.3) * fps))), hand);
  const armVals = runUp.series.armWidth.filter((v): v is number => v !== null);
  const shoulderW = SHOULDER_W;
  const metricsTruth: Record<string, number> = {
    frontKneeAtFootContact: aF.frontKnee[0]!,
    frontKneeAtRelease: aR.frontKnee[0]!,
    trunkSideBendAtRelease: aR.trunkSideBend[0]!,
    hipShoulderSeparation: aB.shoulderHipSeparation[0]!,
    counterRotation: action.counterRot,
    releaseHeight: aR.wristHeight[0]! * 100,
    runUpArmWidth: (armVals.reduce((a, b) => a + b, 0) / armVals.length) * shoulderW * 100,
    strideLength: Math.hypot(fClean[27][0] - fClean[28][0], fClean[27][2] - fClean[28][2]),
    approachSpeed: action.approach * 3.6,
  };

  const clip: PoseClip = {
    hand,
    times,
    frames,
    quality: options.quality ?? Array.from({ length: n }, (_, i) => (lowFrames.has(i) ? 'l' : 'm')).join(''),
    coverage: options.coverage ?? 0.95,
    sourceFps: fps,
    hipTrack: options.withHipTrack === false ? null : { hip: hipPx, trunkPx, steadyCamera: true },
    speed: options.speed ?? null,
  };
  return {
    clip,
    truth: {
      action,
      frames: { backFootContact: Math.round(tB * fps), frontFootContact: Math.round(tF * fps), release: rIndex },
      releaseHeight: wrist[1] - ground,
      strideLength: Math.hypot(fClean[27][0] - fClean[28][0], fClean[27][2] - fClean[28][2]),
      pitchPx: PITCH_METRES * Math.cos(yaw) * PX_PER_M,
      creasePx: CREASE_METRES * Math.sin(yaw) * PX_PER_M,
      metresPerPx: 1 / PX_PER_M,
      metrics: metricsTruth,
      eventFrames: { backFootContact: tB * fps, frontFootContact: tF * fps, release: tPeak * fps },
    },
  };
}

/** A set of clips of one steady bowler. */
export function makeBaselineClips(action: Partial<Action> = {}, count = 4, options: SynthOptions = {}): PoseClip[] {
  return Array.from({ length: count }, (_, i) => makeClip(action, { ...options, seed: (options.seed ?? 100) + i }).clip);
}
