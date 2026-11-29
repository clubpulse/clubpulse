/**
 * A made-up right-handed batter and bat for tests. The skeleton and the bat are built from angles, lengths and a
 * swing chosen here, so the true value of every batting measure is known, including between frames. Nothing in this
 * file comes from video of a real player, a broadcast or any other recording.
 */
import {
  batDirection, batElevation, batStickLean, batPath, backKnee, bladeRoll, classifyShot, frontKnee, headFromFoot, headOverKnee, mirrorFrame, mirrorPoint, openness, pitchAxis,
  shareOfBase, strideOf, sweetSpot, BAT_LENGTH, BLADE_AT, BLADE_WIDTH, SHOT_CLASSES, SWEET_SPOT, SWING_FLOOR, SWING_SHARE, type ShotClass,
} from '@/lib/accuracy/batting-defs';
import type { BatTrack } from '@/lib/accuracy/batting';
import type { Hand, PoseClip, PoseFrame, Vec3 } from '@/lib/action-change/types';
import { add3, mul3, norm3, path, rng, smooth, sub3 } from './bowler-synth';

const RAD = Math.PI / 180;
const HIP_W = 0.3, SHOULDER_W = 0.4, THIGH = 0.5, ANKLE_UP = 0.08, TRUNK_Y = 0.48;
const RADIUS = SWEET_SPOT * BAT_LENGTH;
/** Height the front foot must rise to count as the trigger, metres. */
export const TRIGGER_LIFT = 0.03;
/** Degrees below its highest angle at which the bat counts as having reached the top of the backlift. */
export const BACKLIFT_BAND = 2;

export type BatAction = {
  kind: ShotClass;
  stride: number; kneeF: number; kneeB: number;
  hipOpen: number; shoulderOpen: number;
  leanZ: number; driftM: number; driftDir: number; transfer: number;
  faceTilt: number; pathAngle: number; attack: number; speed: number; thetaPre: number;
  /** Seconds after the bowler's release that the front foot lifts. */
  trigOffset: number;
  /** Extended scenes only. How far the swing turns out of its plane by the end, degrees: 0 is a swing in one plane. */
  nonPlanar: number;
  /** Share of the bat's speed lost at once when it meets the ball: 0 is a smooth corner, 0.25 a jolt. */
  impact: number;
  /** How far the blade is turned about the bat from square to the swing at contact, degrees, and how fast that is changing, degrees per second. */
  roll: number; rollRate: number;
};

export type BatTruth = {
  action: BatAction;
  metrics: Record<string, number>;
  /** Events as (fractional) frame numbers. */
  eventFrames: { stance: number; trigger: number; backliftPeak: number; frontFootLanding: number; downswingStart: number; contact: number; followThroughEnd: number };
  /** The pitch and crease lengths on the picture, as the stumps would give them. */
  pitchPx: number; creasePx: number; metresPerPx: number;
  shotClass: number;
  releaseFrame: number;
};

export type BatSynthOptions = {
  fps?: number; seed?: number; noise?: number; blur?: number; depthNoiseRatio?: number; yaw?: number; modelScale?: number;
  /** How far past a frame the events fall, 0 to 1. */
  eventPhase?: number;
  kind?: ShotClass;
  partial?: Partial<BatAction>;
  /** Hide the bat (conf near zero, big error) around contact or backlift. */
  batHidden?: 'contact' | 'backlift';
  coverage?: number;
  withBowlerRelease?: boolean;
  /**
   * Extended scenes (the default): left-handers about three in ten, swings that leave their plane, a jolt at contact,
   * a wide range of bat speeds and a blade that is turned. False gives the earlier right-handed single-plane scenes,
   * with the same random draws, so the earlier published numbers can be repeated.
   */
  extended?: boolean;
  hand?: Hand;
  /** How long the shutter is open, seconds. Overrides `blur` for the smear on the bat, and gives the tracker a streak per frame to read. */
  shutter?: number;
  /** Give the clip a ball track (the tracker saw the ball near contact). */
  ball?: boolean;
  /** One-sigma ball position noise across the picture, metres. */
  ballSigma?: number;
  /** Leave the blade edges out, as a tracker that only finds the handle and the toe would. */
  noBlade?: boolean;
};

export type BatClip = PoseClip & {
  bat: BatTrack | null;
  ball: (Vec3 | null)[] | null;
  bowlerRelease: { time: number; sigmaFrames: number } | null;
};

function design(kind: ShotClass, r: ReturnType<typeof rng>): BatAction {
  const u = (a: number, b: number) => a + (b - a) * r.next();
  const base = {
    stride: u(0.55, 0.95), kneeF: u(140, 168), kneeB: u(150, 172), hipOpen: u(-5, 35), shoulderOpen: u(-5, 40),
    leanZ: u(0.1, 0.22), driftM: u(0, 0.05), driftDir: u(0, 6.28), transfer: u(0.03, 0.12), faceTilt: u(-12, 12), trigOffset: u(-0.02, 0.08),
    nonPlanar: 0, impact: 0, roll: 0, rollRate: 0,
  };
  switch (kind) {
    case 'drive': return { kind, ...base, pathAngle: u(-18, 18), attack: u(-8, 18), speed: u(18, 30), thetaPre: u(1.9, 2.4) };
    case 'pull': return { kind, ...base, pathAngle: u(52, 82), attack: u(-28, -4), speed: u(18, 30), thetaPre: u(1.9, 2.4) };
    case 'cut': return { kind, ...base, pathAngle: u(-82, -52), attack: u(-22, 6), speed: u(18, 30), thetaPre: u(1.9, 2.4) };
    default: return { kind, ...base, pathAngle: u(-20, 20), attack: u(-30, -12), speed: u(3.5, 6.5), thetaPre: u(0.7, 0.9) };
  }
}

const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotate = (v: Vec3, axis: Vec3, ang: number): Vec3 => {
  const c = Math.cos(ang), s = Math.sin(ang), d = dot3(axis, v), x = cross3(axis, v);
  return [v[0] * c + x[0] * s + axis[0] * d * (1 - c), v[1] * c + x[1] * s + axis[1] * d * (1 - c), v[2] * c + x[2] * s + axis[2] * d * (1 - c)];
};

export function makeBatClip(options: BatSynthOptions = {}): { clip: BatClip; truth: BatTruth } {
  const fps = options.fps ?? 120;
  const seed = options.seed ?? 1;
  const r = rng(seed);
  // Separate random streams for what was added later, so the earlier scenes repeat draw for draw.
  const rx = rng(seed * 7919 + 4242);
  const rn = rng(seed * 104729 + 17);
  const extended = options.extended ?? true;
  const kind = options.kind ?? SHOT_CLASSES[Math.floor(r.next() * 4)];
  const base = design(kind, r);
  const ux = (a: number, b: number) => a + (b - a) * rx.next();
  const ext: Partial<BatAction> = extended
    ? {
      speed: base.speed * (kind === 'defence' ? ux(0.8, 1.3) : ux(0.55, 1.3)),
      nonPlanar: ux(-20, 20), impact: ux(0, 0.25), roll: ux(-18, 18), rollRate: ux(-40, 40),
    }
    : {};
  const handDraw = rx.next();
  const hand: Hand = options.hand ?? (extended && handDraw < 0.3 ? 'left' : 'right');
  const mirror = hand === 'left';
  const action: BatAction = { ...base, ...ext, ...options.partial };
  const noise = options.noise ?? 0.008;
  const blur = options.blur ?? 0;
  const depthRatio = options.depthNoiseRatio ?? 1;
  const yawDeg = options.yaw ?? 0;
  const yaw = yawDeg * RAD;
  const modelScale = options.modelScale ?? 1;
  const phase = (options.eventPhase ?? 0) / fps;
  const M = (p: Vec3): Vec3 => (mirror ? mirrorPoint(p) : p);

  // Timeline.
  const grid = (t: number) => Math.round(t * fps) / fps;
  const tRel = grid(1.0);
  const tTrig = grid(tRel + action.trigOffset) + phase;
  const tF = tTrig + 0.28;
  const tC = tF + 0.22;
  const omega0 = action.speed / RADIUS;
  const Td = Math.min(0.45, Math.max(0.1, (3 * action.thetaPre) / omega0));
  const omegaC = (3 * action.thetaPre) / Td;
  const tBL = tC - Td;
  const Tf = 0.3;
  const tE = tC + Tf;
  const tEnd = grid(tE + 0.25);
  const n = Math.round(tEnd * fps) + 1;

  // Legs: solve the hip height and the foot positions so the knees have the chosen angles at contact.
  const dF = 2 * THIGH * Math.sin((action.kneeF * RAD) / 2);
  const dB = 2 * THIGH * Math.sin((action.kneeB * RAD) / 2);
  const S = action.stride;
  const zfC = ((dF * dF - dB * dB) / S + S) / 2;
  const zbC = zfC - S;
  const Vc = Math.sqrt(Math.max(0.05, dF * dF - zfC * zfC));
  const Hc = Vc + ANKLE_UP;
  const D = action.transfer;
  const S0 = 0.3;

  const zb = (t: number) => zbC + D * (1 - smooth((t - tF) / (tC - tF)));
  const zf = (t: number) => (t >= tF ? zfC + D * (1 - smooth((t - tF) / (tC - tF))) : zbC + D + S0 + (S - S0) * smooth((t - tTrig) / (tF - tTrig)));
  const hipH = (t: number) => path(t, [[tTrig, Hc + 0.03], [tF, Hc + 0.05], [tC, Hc], [tE, Hc - 0.03]]);
  const tMid = (tTrig + tF) / 2;
  // The front foot rises, then comes down in a straight line and stops: a landing, not a fade.
  const lift = (t: number) => (t <= tTrig ? 0 : t < tMid ? 0.12 * smooth((t - tTrig) / (tMid - tTrig)) : t < tF ? 0.12 * (1 - (t - tMid) / (tF - tMid)) : 0);
  const bendDir = (axis: Vec3): Vec3 => { const b: Vec3 = [0.5, 0, 1]; const k = dot3(b, axis); return norm3(sub3(b, mul3(axis, k))); };
  const knee = (hip: Vec3, ankle: Vec3): Vec3 => {
    const d = Math.min(0.999, Math.hypot(...sub3(ankle, hip)));
    const axis = norm3(sub3(ankle, hip));
    return add3(mul3(add3(hip, ankle), 0.5), mul3(bendDir(axis), Math.sqrt(Math.max(0, THIGH * THIGH - (d / 2) ** 2))));
  };

  // Bat. It swings about the handle; the speed of the hitting point at contact and its direction are designed.
  const uC = norm3([Math.sin(action.faceTilt * RAD), -Math.cos(action.faceTilt * RAD), 0.2]);
  const vWant: Vec3 = [Math.sin(action.pathAngle * RAD) * Math.cos(action.attack * RAD), Math.sin(action.attack * RAD), Math.cos(action.pathAngle * RAD) * Math.cos(action.attack * RAD)];
  const vProj = norm3(sub3(vWant, mul3(uC, dot3(vWant, uC))));
  const nAx = norm3(cross3(uC, vProj));
  const uStance = norm3([0.1, -0.95, 0.3]);
  const uBL = rotate(uC, nAx, -action.thetaPre);
  const uBase = (t: number): Vec3 => {
    if (t >= tBL) {
      // The bat speeds up smoothly to contact and loses speed at once when it meets the ball: a corner at the peak, as in a real hit.
      const p = Math.min(1, (t - tBL) / Td), q = Math.min(1, Math.max(0, (t - tC) / Tf));
      const theta = t <= tC ? -action.thetaPre + (omegaC * Td * p ** 3) / 3 : -action.thetaPre + (omegaC * Td) / 3 + ((1 - action.impact) * omegaC * Tf * (1 - (1 - q) ** 2.5)) / 2.5;
      return rotate(uC, nAx, theta);
    }
    const w = smooth((t - (tTrig - 0.05)) / (tBL - (tTrig - 0.05)));
    return norm3(add3(mul3(uStance, 1 - w), mul3(uBL, w)));
  };
  // A swing that leaves its plane: the whole bat is turned about the vertical as it comes through.
  const Y: Vec3 = [0, 1, 0];
  const beta = (t: number) => action.nonPlanar * RAD * smooth((t - tBL) / (tC + 0.15 - tBL));
  const batU = (t: number): Vec3 => rotate(uBase(t), Y, beta(t));
  // The blade's width direction: square to the swing, then turned about the bat by the roll.
  const bladeW = (t: number): Vec3 => {
    const u0 = uBase(t);
    const w0 = norm3(sub3(nAx, mul3(u0, dot3(nAx, u0))));
    return rotate(rotate(w0, Y, beta(t)), batU(t), (action.roll + action.rollRate * (t - tC)) * RAD);
  };

  const hS: Vec3 = [0.05, -0.2, 0.3], hB: Vec3 = [-0.02, 0.0, 0.15], hC: Vec3 = [0.02, -0.2, 0.4], hE: Vec3 = [0, 0.1, 0.25];
  const handsRel = (t: number): Vec3 => [0, 1, 2].map((k) => path(t, [[tTrig - 0.1, hS[k]], [tBL, hB[k]], [tC, hC[k]], [tE, hE[k]]])) as Vec3;

  type Built = { f: PoseFrame; handle: Vec3; toe: Vec3; w: Vec3 };
  const build = (t: number): Built => {
    const psiH = path(t, [[tTrig, 0], [tC, action.hipOpen], [tE, action.hipOpen + 15]]) * RAD;
    const psiS = path(t, [[tTrig, 0], [tC, action.shoulderOpen], [tE, action.shoulderOpen + 20]]) * RAD;
    const lineH: Vec3 = [Math.sin(psiH), 0, Math.cos(psiH)];
    const lineS: Vec3 = [Math.sin(psiS), 0, Math.cos(psiS)];
    const ramp = smooth((t - tF) / (tC - tF));
    const lean = path(t, [[tTrig, 0.05], [tF, action.leanZ - 0.03], [tC, action.leanZ]]);
    const T: Vec3 = [action.driftM * Math.cos(action.driftDir) * ramp, TRUNK_Y, lean + action.driftM * Math.sin(action.driftDir) * ramp];
    const frontHip = mul3(lineH, HIP_W / 2), backHip = mul3(lineH, -HIP_W / 2);
    const frontSh = add3(T, mul3(lineS, SHOULDER_W / 2)), backSh = add3(T, mul3(lineS, -SHOULDER_W / 2));
    const H = hipH(t);
    const frontAnkle: Vec3 = [0, -H + ANKLE_UP + lift(t), zf(t)];
    const backAnkle: Vec3 = [0, -H + ANKLE_UP, zb(t)];
    const handle = add3(T, handsRel(t));
    const u = batU(t);
    const toe = add3(handle, mul3(u, BAT_LENGTH));
    const f: PoseFrame = new Array(33).fill(null).map(() => [0, 0, 0] as Vec3);
    const head = add3(T, [0, 0.25, 0.03]);
    for (let k = 0; k <= 10; k++) f[k] = head;
    f[11] = frontSh; f[12] = backSh; // right-handed: the left side faces the bowler
    f[15] = add3(handle, [0, 0, 0.04]); f[16] = add3(handle, [0, 0, -0.04]);
    f[13] = mul3(add3(frontSh, f[15]), 0.5); f[14] = mul3(add3(backSh, f[16]), 0.5);
    for (const k of [17, 19, 21]) f[k] = f[15];
    for (const k of [18, 20, 22]) f[k] = f[16];
    f[23] = frontHip; f[24] = backHip;
    f[25] = knee(frontHip, frontAnkle); f[26] = knee(backHip, backAnkle);
    f[27] = frontAnkle; f[28] = backAnkle;
    f[29] = add3(frontAnkle, [0, -ANKLE_UP, 0]); f[30] = add3(backAnkle, [0, -ANKLE_UP, 0]);
    f[31] = add3(f[29], [0.15, 0, 0]); f[32] = add3(f[30], [0.15, 0, 0]);
    return { f, handle, toe, w: bladeW(t) };
  };

  // Camera frame: image x across the picture, y up, z away from the lens.
  const toView = (p: Vec3): Vec3 => [Math.cos(yaw) * p[2] - Math.sin(yaw) * p[0], p[1], Math.sin(yaw) * p[2] + Math.cos(yaw) * p[0]];
  const viewBuilt = (t: number) => { const b = build(t); return { f: b.f.map(toView), handle: toView(b.handle), toe: toView(b.toe), w: toView(b.w) }; };
  const axis = pitchAxis(yawDeg);

  // Truth, to a fraction of a frame, from dense samples of the exact motion.
  const dtd = 0.0005;
  const speedAt = (t: number) => { const a = viewBuilt(t - dtd), b = viewBuilt(t + dtd); const p = sweetSpot(a.handle, a.toe), q = sweetSpot(b.handle, b.toe); return Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / (2 * dtd); };
  let tPeakSpeed = tBL, vPeak = 0;
  for (let t = tBL; t <= tE; t += dtd) { const s = speedAt(t); if (s > vPeak) { vPeak = s; tPeakSpeed = t; } }
  let tDown = tBL;
  for (let t = tBL; t <= tPeakSpeed; t += dtd) if (speedAt(t) > Math.max(SWING_SHARE * vPeak, SWING_FLOOR)) { tDown = t; break; }
  let tEndFollow = tE;
  for (let t = tPeakSpeed; t <= tE + 0.1; t += dtd) if (speedAt(t) < Math.max(SWING_SHARE * vPeak, SWING_FLOOR)) { tEndFollow = t; break; }
  // The trigger is when the front foot is 3 cm off the ground: a smooth start has no sharp corner to find.
  let tTrigEvent = tTrig;
  for (let t = tTrig; t <= tF; t += dtd) if (lift(t) >= TRIGGER_LIFT) { tTrigEvent = t; break; }
  // The backlift top is when the bat first comes within 2 degrees of its highest angle before the downswing: the very top is flat, so it has no sharp moment to find.
  let elMax = -Infinity;
  for (let t = 0; t <= tDown; t += dtd * 4) { const b = viewBuilt(t); elMax = Math.max(elMax, batElevation(b.handle, b.toe)); }
  let tBLpeak = 0;
  for (let t = 0; t <= tDown; t += dtd * 4) { const b = viewBuilt(t); if (batElevation(b.handle, b.toe) >= elMax - BACKLIFT_BAND) { tBLpeak = t; break; } }

  const fC = viewBuilt(tPeakSpeed), fB = viewBuilt(tBLpeak), fL = viewBuilt(tF), f0 = viewBuilt(0);
  // The velocity at contact is the one just BEFORE the ball is met: the bat loses speed at once after it.
  const a1 = viewBuilt(tPeakSpeed - dtd), a2 = viewBuilt(tPeakSpeed);
  const s1 = sweetSpot(a1.handle, a1.toe), s2 = sweetSpot(a2.handle, a2.toe);
  const vel: Vec3 = [(s2[0] - s1[0]) / dtd, (s2[1] - s1[1]) / dtd, (s2[2] - s1[2]) / dtd];
  const bp = batPath(vel, axis)!;
  const hl = headFromFoot(fL.f, 'right'), hc = headFromFoot(fC.f, 'right');
  const axisOf = (b: { handle: Vec3; toe: Vec3 }): Vec3 => norm3(sub3(b.toe, b.handle));
  const uTan = mul3(sub3(axisOf(a2), axisOf(a1)), 1 / dtd);
  const kph = Math.hypot(...vel) * 3.6;
  const metrics: Record<string, number> = {
    headDrift: Math.hypot(hc[0] - hl[0], hc[1] - hl[1]) * 100,
    headOverFrontKnee: headOverKnee(fC.f, 'right'),
    batFrontKnee: frontKnee(fC.f, 'right')!,
    batBackKnee: backKnee(fC.f, 'right')!,
    battingStride: strideOf(fL.f),
    hipOpenness: openness(fC.f, 'right', 'hip', axis)!,
    shoulderOpenness: openness(fC.f, 'right', 'shoulder', axis)!,
    backliftHeight: batElevation(fB.handle, fB.toe),
    backliftDirection: batDirection(fB.handle, fB.toe, axis)!,
    batPathAngle: bp.path,
    attackAngle: bp.attack,
    // The face of the blade: turned about the bat from square to the swing. The lean of the stick is kept as batStickLean.
    batFaceTilt: bladeRoll(axisOf(a2), uTan, fC.w) ?? 0,
    batStickLean: batStickLean(fC.handle, fC.toe, axis),
    batSpeed: kph,
    triggerTiming: (tTrigEvent - tRel) * fps,
    weightTransfer: shareOfBase(fC.f, 'right')! - shareOfBase(f0.f, 'right')!,
    shotClass: extended ? SHOT_CLASSES.indexOf(classifyShot(bp.path, kph)) : SHOT_CLASSES.indexOf(action.kind),
  };

  // The clip: the exact motion at each frame, then what a pose model and a bat tracker would make of it.
  const PX_PER_M = 220;
  const times: number[] = [], frames: PoseFrame[] = [], handle: Vec3[] = [], toe: Vec3[] = [], conf: number[] = [], blurExt: number[] = [];
  const bladeA: Vec3[] = [], bladeB: Vec3[] = [], bladeConf: number[] = [];
  const streak: { handle: [Vec3, Vec3]; toe: [Vec3, Vec3] }[] = [];
  const hipPx: { x: number; y: number }[] = [], trunkPx: number[] = [];
  const prev: { f?: PoseFrame; toe?: Vec3 } = {};
  const exposure = options.shutter !== undefined ? options.shutter : blur * (0.5 / fps);
  const hiddenAt = (t: number) => (options.batHidden === 'contact' ? Math.abs(t - tPeakSpeed) < 0.04 : options.batHidden === 'backlift' ? Math.abs(t - tBLpeak) < 0.04 : false);
  const gaussN = (sxy: number, ratio: number): Vec3 => [rn.gauss() * sxy, rn.gauss() * sxy, rn.gauss() * sxy * ratio];
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    times.push(t);
    const v = viewBuilt(t);
    const speedF = (a: Vec3, b: Vec3 | undefined) => (b ? Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * fps : 0);
    const noisy = v.f.map((p, k) => {
      const sp = speedF(p, prev.f?.[k]);
      const extra = blur * sp * 0.01;
      const sxy = noise + extra;
      return [p[0] * modelScale + r.gauss() * sxy, p[1] * modelScale + r.gauss() * sxy, p[2] * modelScale + r.gauss() * sxy * depthRatio] as Vec3;
    });
    frames.push(mirror ? mirrorFrame(noisy) : noisy);
    const toeSpeed = speedF(v.toe, prev.toe);
    const smear = toeSpeed * exposure;
    const hide = hiddenAt(t);
    const sb = noise * 1.3 + 0.3 * smear + (hide ? 0.08 : 0);
    const jitter = (p: Vec3): Vec3 => [p[0] + r.gauss() * sb, p[1] + r.gauss() * sb, p[2] + r.gauss() * sb * depthRatio];
    handle.push(M(mul3(jitter(v.handle), modelScale))); toe.push(M(mul3(jitter(v.toe), modelScale)));
    const cf = hide ? 0.05 : Math.min(1, Math.max(0.1, 1 - smear / 0.25));
    conf.push(cf);
    blurExt.push(smear);
    // The blade edges: marked partway down the bat, a little less sharply than the handle and toe. The width of the blade is seen only if the camera is not looking along it.
    {
      const mid = add3(v.handle, mul3(sub3(v.toe, v.handle), BLADE_AT));
      const half = mul3(v.w, BLADE_WIDTH / 2);
      const sbe = noise * 1.5 + 0.3 * smear + (hide ? 0.08 : 0);
      const ea = add3(sub3(mid, half), gaussN(sbe, depthRatio)), eb = add3(add3(mid, half), gaussN(sbe, depthRatio));
      bladeA.push(M(mul3(ea, modelScale))); bladeB.push(M(mul3(eb, modelScale)));
      const vis = Math.hypot(v.w[0], v.w[1]) / Math.max(1e-9, Math.hypot(v.w[0], v.w[1], v.w[2]));
      bladeConf.push(Math.min(cf, Math.min(1, Math.max(0.05, vis * 1.3))));
    }
    // A smeared frame shows where the bat was when the shutter opened and when it closed.
    if (exposure >= 0.0005) {
      const o = viewBuilt(t - exposure / 2), c = viewBuilt(t + exposure / 2);
      const sbs = noise * 2;
      const mk = (p: Vec3) => M(mul3(add3(p, gaussN(sbs, depthRatio)), modelScale));
      streak.push({ handle: [mk(o.handle), mk(c.handle)], toe: [mk(o.toe), mk(c.toe)] });
    }
    prev.f = v.f; prev.toe = v.toe;
    hipPx.push({ x: 100 + r.gauss(), y: 400 + r.gauss() });
    const mid = (a: Vec3, b: Vec3) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    const sh = mid(v.f[11], v.f[12]), hp = mid(v.f[23], v.f[24]);
    trunkPx.push(Math.hypot(sh[0] - hp[0], sh[1] - hp[1], sh[2] - hp[2]) * PX_PER_M + r.gauss());
  }

  // The ball, where the tracker saw it: straight in toward the batter, and away along the bat's path after the meeting, with gravity.
  let ball: (Vec3 | null)[] | null = null;
  if (options.ball) {
    const pc = sweetSpot(fC.handle, fC.toe);
    const vin = toView([0.3, -2.5, -28]);
    const speedOut = Math.max(8, 1.25 * Math.hypot(...vel));
    const vout = mul3(norm3(vel), speedOut);
    const sigB = options.ballSigma ?? 0.02;
    ball = [];
    for (let i = 0; i < n; i++) {
      const t = i / fps, tau = t - tPeakSpeed;
      if (Math.abs(tau) > 0.1 || rn.next() < 0.1) { ball.push(null); continue; }
      const vv = tau < 0 ? vin : vout;
      const p: Vec3 = [pc[0] + vv[0] * tau, pc[1] + vv[1] * tau - 4.9 * tau * tau, pc[2] + vv[2] * tau];
      ball.push(M(mul3(add3(p, gaussN(sigB, depthRatio)), modelScale)));
    }
  }

  const clip: BatClip = {
    hand, times, frames,
    quality: 'm'.repeat(n), coverage: options.coverage ?? 0.95, sourceFps: fps,
    hipTrack: { hip: hipPx, trunkPx, steadyCamera: true },
    speed: null,
    bat: { handle, toe, conf, blur: blurExt, blade: options.noBlade ? null : { a: bladeA, b: bladeB, conf: bladeConf }, streak: streak.length ? streak : null, exposure: streak.length ? exposure : undefined },
    ball,
    bowlerRelease: options.withBowlerRelease === false ? null : { time: tRel + (r.gauss() * 0.3) / fps, sigmaFrames: 0.3 },
  };
  return {
    clip,
    truth: {
      action, metrics,
      eventFrames: { stance: 0, trigger: tTrigEvent * fps, backliftPeak: tBLpeak * fps, frontFootLanding: tF * fps, downswingStart: tDown * fps, contact: tPeakSpeed * fps, followThroughEnd: tEndFollow * fps },
      pitchPx: 20.12 * Math.cos(yaw) * PX_PER_M, creasePx: 2.64 * Math.sin(yaw) * PX_PER_M, metresPerPx: 1 / PX_PER_M,
      shotClass: metrics.shotClass,
      releaseFrame: tRel * fps,
    },
  };
}
