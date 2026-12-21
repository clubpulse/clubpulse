import { clipCoverage, clipFps } from '../action-change/metrics';
import { median } from '../action-change/geometry';
import { MIN_COVERAGE, MIN_FPS, type PoseClip, type PoseFrame, type Vec3 } from '../action-change/types';
import {
  backKnee, batDirection, batElevation, batPath, batterSide, mirrorFrame, mirrorPoint, SWEET_SPOT, classifyShot, frontKnee, headFromFoot, headOverKnee,
  openness, pitchAxis, shareOfBase, strideOf, sweetSpot, SHOT_RULE, SWING_FLOOR, SWING_SHARE, type PitchAxis, type ShotClass,
} from './batting-defs';
import { CALIBRATION, type Calibration } from './calibration';
import { estimateCamera, scaleFactor, scaleFrames, type CameraEstimate, type StumpsView } from './camera';
import { fitAt, fitHinge, rtsSmooth } from './filters';
import { gate, type ErrorSource } from './gate';
import { boneLengths, constrainLimbs } from './limbs';
import { globalSigma, localSigma, mad, qualityAround, smoothFrames, type Measure } from './measure';
import { ACCURACY_TARGETS, type AccuracyId } from './targets';
import { Z90, type Sigma } from './uncertainty';
import { fitRoll, fitSwing, type SwingFit } from './swing';

/**
 * The bat as a rigid segment: handle and toe positions per frame, with the tracker's confidence and the blur streak length (metres) at the toe.
 * Optionally also the two edges of the blade (so the face can be seen, not only the stick) and, where the frame is smeared,
 * the two ends of each streak: where the handle and toe were when the shutter opened and when it closed.
 */
export type BatTrack = {
  handle: Vec3[]; toe: Vec3[]; conf: number[]; blur: number[];
  /** The left and right edges of the blade, marked partway down the bat, and the tracker's confidence in each frame's pair. */
  blade?: { a: Vec3[]; b: Vec3[]; conf: number[] } | null;
  /** Start and end of the streak per frame, for the handle and the toe. Needs `exposure`. */
  streak?: { handle: [Vec3, Vec3]; toe: [Vec3, Vec3] }[] | null;
  /** How long the shutter was open, seconds. */
  exposure?: number;
};
export type BattingClip = PoseClip & {
  stumps?: StumpsView | null;
  bat?: BatTrack | null;
  /** The ball's position per frame where the tracker saw it (null where it did not). Optional: a phone often cannot see it. */
  ball?: (Vec3 | null)[] | null;
  /** When the bowler let go, in the same clock as `times`, and how well that is known. Present when the bowler is in frame. */
  bowlerRelease?: { time: number; sigmaFrames: number } | null;
};

export type BattingEvents = {
  stance: number | null; trigger: number | null; backliftPeak: number | null; frontFootLanding: number | null;
  downswingStart: number | null; contact: number | null; followThroughEnd: number | null;
};

export type BattingResult =
  | { ok: false; reason: string }
  | { ok: true; measures: Partial<Record<AccuracyId, Measure>>; fps: number; camera: CameraEstimate | null; events: BattingEvents; bat: { used: boolean; refusal: string | null }; shot: { kind: ShotClass; alt: ShotClass | null } | null };

/** The bat is refused when it is hidden or smeared beyond these limits. */
export const BAT_LIMITS = { minConfidence: 0.5, maxBlurMetres: 0.15, lengthTolerance: 0.15 };
/** Where the stumps were marked and how well they give the camera angle, one sigma in degrees. An ASSUMPTION for real footage. */
export const YAW_SIGMA_DEGREES = 1;
/** With no stumps the angle of the camera to the pitch is unknown; this is how unsure it is. */
const YAW_UNKNOWN_DEGREES = 30;
const SCALE_SIGMA = { stumps: 0.0075, none: 0.05 };
const SHOT_INDEX: readonly ShotClass[] = ['drive', 'pull', 'cut', 'defence'];
const TRIGGER_LIFT = 0.03;
const BACKLIFT_BAND = 2;
const BODY = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const Phi = (x: number) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)); const d = 0.3989423 * Math.exp((-x * x) / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
type Series = (number | null)[];

/** Least-squares line through (i, y) over a window: value at `at`, slope per frame, and the spread of the points about it. */
function quad(values: number[], at: number, half: number): { a: number; b: number; c: number } {
  const c0 = Math.round(at);
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0;
  for (let i = Math.max(0, c0 - half); i <= Math.min(values.length - 1, c0 + half); i++) {
    const t = i - at, y = values[i];
    s0++; s1 += t; s2 += t * t; s3 += t ** 3; s4 += t ** 4; y0 += y; y1 += t * y; y2 += t * t * y;
  }
  const M = [[s0, s1, s2, y0], [s1, s2, s3, y1], [s2, s3, s4, y2]];
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-12) return { a: y0 / Math.max(1, s0), b: 0, c: 0 };
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < 3; r++) { if (r === col) continue; const f = M[r][col] / M[col][col]; for (let k = col; k < 4; k++) M[r][k] -= f * M[col][k]; }
  }
  return { a: M[0][3] / M[0][0], b: M[1][3] / M[1][1], c: M[2][3] / M[2][2] };
}

/** Where a smoothed series peaks, to a fraction of a frame, from a parabola through the points around its highest sample. */
function vertex(values: number[], from: number, to: number, half: number): { at: number; value: number; curvature: number } {
  let k = from;
  for (let i = from; i <= to; i++) if (values[i] > values[k]) k = i;
  const q = quad(values, k, half);
  if (q.c >= -1e-12) return { at: k, value: values[k], curvature: 0 };
  const off = clamp(-q.b / (2 * q.c), -1, 1);
  return { at: k + off, value: q.a + q.b * off + q.c * off * off, curvature: -q.c };
}

/**
 * Where a speed series peaks at a corner: a rising line meeting a falling line, found to a twentieth of a frame by
 * least squares. A bat that meets the ball loses speed at once, so its speed has a corner there, and the corner
 * can be timed far more closely than the flat top of a curve.
 */
function tent(values: number[], from: number, to: number, skip = 0, near?: number): { time: number; apex: number; rise: number; fall: number; rms: number } | null {
  const lo = Math.max(0, from), hi = Math.min(values.length - 1, to);
  if (hi - lo < 6) return null;
  let best: { time: number; apex: number; rise: number; fall: number; rms: number } | null = null;
  const det3 = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const a0 = near === undefined ? lo + 1.5 : Math.max(lo + 1.5, near - 1.5), b0 = near === undefined ? hi - 1.5 : Math.min(hi - 1.5, near + 1.5);
  for (let t0 = a0; t0 <= b0; t0 += 0.05) {
    const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], r = [0, 0, 0];
    for (let i = lo; i <= hi; i++) {
      if (Math.abs(i - t0) < skip) continue;
      const row = [1, Math.min(0, i - t0), Math.max(0, i - t0)];
      for (let a = 0; a < 3; a++) { r[a] += row[a] * values[i]; for (let b = 0; b < 3; b++) N[a][b] += row[a] * row[b]; }
    }
    const d = det3(N);
    if (Math.abs(d) < 1e-12) continue;
    const sol = [0, 1, 2].map((k) => det3(N.map((rowv, a) => rowv.map((v, b) => (b === k ? r[a] : v)))) / d);
    if (!(sol[1] > 0 && sol[2] < 0)) continue;
    let ss = 0;
    let cnt = 0;
    for (let i = lo; i <= hi; i++) { if (Math.abs(i - t0) < skip) continue; cnt++; ss += (values[i] - (sol[0] + sol[1] * Math.min(0, i - t0) + sol[2] * Math.max(0, i - t0))) ** 2; }
    const rms = Math.sqrt(ss / Math.max(1, cnt));
    if (!best || rms < best.rms) best = { time: t0, apex: sol[0], rise: sol[1], fall: sol[2], rms };
  }
  return best;
}

/** First fractional frame in [from, to] (stepping `dir`) at which the series crosses `level`, by straight-line interpolation. */
function crossing(values: number[], from: number, to: number, level: number, rising: boolean): number | null {
  const step = to >= from ? 1 : -1;
  for (let i = from; i !== to; i += step) {
    const a = values[i], b = values[i + step];
    if (b === undefined) break;
    const hit = rising ? a < level && b >= level : a >= level && b < level;
    if (hit) return i + (step * (level - a)) / (b - a);
  }
  return null;
}

type Perturb = { sigma: number; depthShare: number };
/** How far a measure moves when each coordinate of the listed landmarks is wrong by its sigma: finite differences, added in quadrature. */
function frameSigma(g: (f: PoseFrame) => number | null, f: PoseFrame, ids: number[], s: Sigma): Perturb {
  const base = g(f);
  if (base === null) return { sigma: Infinity, depthShare: 0 };
  let xy = 0, z = 0;
  const d = 1e-3;
  for (const k of ids) {
    for (let a = 0; a < 3; a++) {
      const p = f.slice(); const q = [...f[k]] as Vec3; q[a] += d; p[k] = q;
      const v = g(p);
      if (v === null) continue;
      const part = (v - base) / d;
      const sig = a === 2 ? s.z : s.xy;
      if (a === 2) z += (part * sig) ** 2; else xy += (part * sig) ** 2;
    }
  }
  const total = xy + z;
  return { sigma: Math.sqrt(total), depthShare: total > 0 ? z / total : 0 };
}

/** Same for a function of plain numbers (the bat's coordinates). `sig` gives each input's sigma. */
function numSigma(g: (x: number[]) => number | null, x: number[], sig: number[]): Perturb {
  const base = g(x);
  if (base === null) return { sigma: Infinity, depthShare: 0 };
  let xy = 0, z = 0;
  const d = 1e-4;
  for (let i = 0; i < x.length; i++) {
    const p = [...x]; p[i] += d;
    const v = g(p);
    if (v === null) continue;
    const part = ((v - base) / d) * sig[i];
    if (i % 3 === 2) z += part * part; else xy += part * part;
  }
  const total = xy + z;
  return { sigma: Math.sqrt(total), depthShare: total > 0 ? z / total : 0 };
}

/**
 * Measures every batting metric from one clip, with a predicted error for each and a hard gate on it.
 * The structure follows `measureClip`: smooth, hold the bones to length, set the scale from the stumps, find the
 * events to a fraction of a frame, read each value at its event and carry the pose model's noise through to it.
 */
export function measureBatting(input: BattingClip, calibration: Calibration = CALIBRATION): BattingResult {
  // A left-hander is the mirror image of a right-hander: mirror the clip (and the bat and ball) and measure as for a right-hander.
  const clip: BattingClip = input.hand === 'left'
    ? {
      ...input, hand: 'right', frames: input.frames.map(mirrorFrame),
      bat: input.bat ? {
        ...input.bat, handle: input.bat.handle.map(mirrorPoint), toe: input.bat.toe.map(mirrorPoint),
        blade: input.bat.blade ? { ...input.bat.blade, a: input.bat.blade.a.map(mirrorPoint), b: input.bat.blade.b.map(mirrorPoint) } : input.bat.blade,
        streak: input.bat.streak ? input.bat.streak.map((q) => ({ handle: [mirrorPoint(q.handle[0]), mirrorPoint(q.handle[1])], toe: [mirrorPoint(q.toe[0]), mirrorPoint(q.toe[1])] })) : input.bat.streak,
      } : input.bat,
      ball: input.ball ? input.ball.map((b) => (b ? mirrorPoint(b) : null)) : input.ball,
    }
    : input;
  const n = clip.frames.length;
  if (n < 20 || clip.times.length !== n) return { ok: false, reason: 'That clip has too few frames to measure.' };
  const fps = clipFps(clip.times);
  if (fps < MIN_FPS) return { ok: false, reason: 'The frame rate is too low to find the foot landing and the bat contact.' };
  const coverage = clipCoverage(clip);
  if (coverage === null) return { ok: false, reason: 'This clip has no pose quality score, so it cannot be used.' };
  if (coverage < MIN_COVERAGE) return { ok: false, reason: 'The camera saw too little of the batter in this clip. Film with your whole body in frame.' };
  const dt = 1 / fps;
  const hand = clip.hand;
  const side = batterSide(hand);

  // 1. Body: smooth, hold the bones to this player's length, set the size from the stumps.
  const global = globalSigma(clip.frames);
  const smooth = smoothFrames(clip.frames, dt, global, BODY);
  const usable = [...Array(n)].map((_, i) => !clip.quality || clip.quality.length !== n || clip.quality[i] !== 'f');
  const lengths = boneLengths(smooth, usable);
  const camera = estimateCamera(clip.stumps);
  const s = camera ? scaleFactor(smooth, clip.hipTrack?.trunkPx, camera.metresPerPixel) : 1;
  const S = scaleFrames(constrainLimbs(smooth, lengths), s);
  const scaleSigma = camera ? SCALE_SIGMA.stumps : SCALE_SIGMA.none;
  const yaw = camera?.yawDegrees ?? 0;
  const axis: PitchAxis = pitchAxis(yaw);
  const yawSigma = camera ? YAW_SIGMA_DEGREES : YAW_UNKNOWN_DEGREES;
  const half = clamp(Math.round(0.02 * fps), 1, 3);
  const k = (id: AccuracyId) => calibration.k[id] ?? 1;

  const measures: Partial<Record<AccuracyId, Measure>> = {};
  const events: BattingEvents = { stance: 0, trigger: null, backliftPeak: null, frontFootLanding: null, downswingStart: null, contact: null, followThroughEnd: null };
  const put = (id: AccuracyId, value: number, unit: string, sigmaTarget: number, toValue: number, frame: number, source: ErrorSource, qual: { low: number; filled: number }) => {
    const inflation = 1 + 1.0 * qual.low + 2.5 * qual.filled;
    const error = Z90 * k(id) * inflation * sigmaTarget;
    const src: ErrorSource = qual.filled > 0.3 || qual.low > 0.4 ? 'hidden' : source;
    const g = gate(id, error, src);
    measures[id] = { id, value: g.tier === 'withheld' ? null : value, raw: value, valueUnit: unit, halfWidth: error * toValue, error, tier: g.tier, reason: g.reason, source: src, frame: Math.round(frame) };
  };
  const refuse = (id: AccuracyId, why: string, source: ErrorSource) => {
    measures[id] = { id, value: null, raw: NaN, valueUnit: ACCURACY_TARGETS[id].unit, halfWidth: Infinity, error: Infinity, tier: 'withheld', reason: why, source, frame: null };
  };
  const pickSource = (p: Perturb, local: Sigma, extra: { yaw?: boolean; timing?: number; sigma?: number } = {}): ErrorSource => {
    if (extra.yaw) return 'view';
    if (extra.timing && extra.sigma && extra.timing > extra.sigma) return 'framerate';
    if (p.depthShare > 0.5) return 'view';
    return local.xy > global.xy * 1.6 ? 'blur' : 'jitter';
  };

  // 2. Front-foot events. The trigger is the front foot 3 cm off the ground; the landing is where it stops coming down.
  const lift = (f: PoseFrame[]) => f.map((x) => x[side.frontAnkle][1] - x[side.backAnkle][1]);
  const liftS = lift(S), liftRaw = lift(clip.frames);
  const baseLen = Math.min(10, Math.floor(n / 4));
  const base = median(liftS.slice(0, baseLen));
  let iTrig = -1;
  for (let i = baseLen; i < n; i++) if (liftS[i] - base > TRIGGER_LIFT) { iTrig = i; break; }
  // Noise against the 3 cm the foot must rise: above about 0.45 of it, the trigger and the landing are no longer found reliably.
  const snrPenalty = 12 * Math.max(0, Math.hypot(global.xy, global.xy) / TRIGGER_LIFT - 0.45);
  let trig: number | null = null, trigSigmaFrames = 4;
  if (iTrig > 2) {
    const lo = Math.max(0, iTrig - 3), hi = Math.min(n - 1, iTrig + 2);
    const pts: [number, number][] = [];
    for (let i = lo; i <= hi; i++) pts.push([i, liftS[i] - base]);
    const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
    const slope = sxy / sxx;
    if (slope > 0) {
      trig = mx + (TRIGGER_LIFT - my) / slope;
      const local = localSigma(clip.frames, smooth, iTrig, [side.frontAnkle, side.backAnkle], global);
      const sigL = Math.hypot(local.xy, local.xy);
      // When the pose noise is a large share of the 3 cm the foot has to rise, noise alone can look like a lift: that is a failure, not jitter.
      trigSigmaFrames = clamp(Math.hypot(sigL / Math.sqrt(sxx), sigL / Math.sqrt(baseLen)) / slope, 0.1, 8) + snrPenalty;
    }
  }
  events.trigger = trig;
  // The landing: after the foot has been up, the last time it comes back to within 1 cm of where it started.
  let landing: number | null = null;
  let landingSigmaFrames = 2;
  if (trig !== null) {
    let pk = Math.round(trig);
    for (let i = Math.round(trig); i < Math.min(n - 1, Math.round(trig + 0.6 * fps)); i++) if (liftS[i] > liftS[pk]) pk = i;
    // A running median of the raw heights, not the smoothed ones, finds where the foot is back within 2 cm of the ground.
    const med5 = (i: number) => median(liftRaw.slice(Math.max(0, i - 2), Math.min(n, i + 3)));
    let c = pk;
    while (c < n - 3 && med5(c) - base > 0.02) c++;
    const reach = Math.max(3, Math.round(0.12 * fps));
    const fit = fitHinge(liftRaw, c - reach, c + reach);
    landing = fit && Math.abs(fit.time - c) <= reach ? fit.time : c;
    if (fit) landingSigmaFrames = clamp((0.7 * fit.rms) / Math.max(1e-4, Math.abs(fit.before)), 0.3, 20) + snrPenalty;
  }
  events.frontFootLanding = landing;

  // 3. The bat: smooth handle and toe, hold the length, find the swing.
  let batRefusal: string | null = null;
  let contact: number | null = null;
  let cornerSlope = 0;
  let cornerRms = 0;
  let contactSpeed: number | null = null;
  let swing: SwingFit | null = null;
  let batFit: null | {
    pos: Vec3[]; handle: Vec3[]; toe: Vec3[]; spot: Vec3[]; speed: number[]; sigmaPos: Sigma; sigmaV: number; curve: number; half: number;
  } = null;
  const bat = clip.bat;
  if (bat && bat.handle.length === n && bat.toe.length === n) {
    const raw = (arr: Vec3[], a: number) => arr.map((p) => p[a]);
    const d3 = (v: number[]) => v.slice(3).map((_, i) => v[i + 3] - 3 * v[i + 2] + 3 * v[i + 1] - v[i]);
    const noise = (axes: number[]) => { const all: number[] = []; for (const a of axes) for (const arr of [bat.handle, bat.toe]) all.push(...d3(raw(arr, a))); return Math.max(0.002, mad(all) / Math.sqrt(20)); };
    const sg: Sigma = { xy: noise([0, 1]), z: noise([2]) };
    const sm = (arr: Vec3[]) => {
      const out = arr.map((p) => [...p] as Vec3);
      for (let a = 0; a < 3; a++) { const r = rtsSmooth(raw(arr, a), dt, a === 2 ? sg.z : sg.xy); for (let i = 0; i < n; i++) out[i][a] = r[i]; }
      return out.map((p) => [p[0] * s, p[1] * s, p[2] * s] as Vec3);
    };
    const hS = sm(bat.handle), tS0 = sm(bat.toe);
    const len = tS0.map((t, i) => Math.hypot(t[0] - hS[i][0], t[1] - hS[i][1], t[2] - hS[i][2]));
    const good = len.filter((_, i) => bat.conf[i] >= BAT_LIMITS.minConfidence);
    const L = good.length >= 5 ? median(good) : median(len);
    // A bat is a rigid stick: hold the toe at the one length the clip shows.
    const tS = tS0.map((t, i) => { const d = [t[0] - hS[i][0], t[1] - hS[i][1], t[2] - hS[i][2]]; const m = Math.hypot(d[0], d[1], d[2]) || 1; return [hS[i][0] + (d[0] / m) * L, hS[i][1] + (d[1] / m) * L, hS[i][2] + (d[2] / m) * L] as Vec3; });
    const spot = hS.map((h, i) => sweetSpot(h, tS[i]));
    // The speed is taken over about 24 ms (12 ms each side) whatever the frame rate, so a faster camera does not make it noisier.
    const kb = clamp(Math.round(0.012 * fps), 1, 8);
    const speed = spot.map((_, i) => { const a = Math.max(0, i - kb), b = Math.min(n - 1, i + kb); return Math.hypot(spot[b][0] - spot[a][0], spot[b][1] - spot[a][1], spot[b][2] - spot[a][2]) / ((b - a) * dt); });
    // The contact comes after the front foot is down: look for the bat's speed peak from there on.
    const startAt = landing !== null ? clamp(Math.floor(landing) - 2, 2, n - 8) : 2;
    // A rough peak from the speed averaged over about 20 ms, so a noisy frame cannot pick the wrong place; the corner fit then refines it.
    const boxHalf = Math.max(1, Math.round(0.01 * fps));
    const boxed = speed.map((_, i) => { let a = 0, c = 0; for (let j = Math.max(0, i - boxHalf); j <= Math.min(n - 1, i + boxHalf); j++) { a += speed[j]; c++; } return a / c; });
    let peak = vertex(boxed, startAt, n - 3, 2);
    const W = Math.max(6, Math.round(0.08 * fps));
    const rough = tent(speed, Math.round(peak.at) - W, Math.round(peak.at) + W);
    // The smoothing rounds the corner, so the two lines are refitted without the frames nearest it.
    const corner = rough ? tent(speed, Math.round(peak.at) - W, Math.round(peak.at) + W, clamp(Math.round(0.02 * fps), 1, 9) + 0.5, rough.time) ?? rough : null;
    if (corner) peak = { at: corner.time, value: corner.apex, curvature: peak.curvature };
    cornerSlope = corner ? Math.abs(corner.rise) + Math.abs(corner.fall) : 0;
    cornerRms = corner ? corner.rms : 0;
    // Residuals of the raw bat from its smoothed path near the swing give the tracker's noise there.
    const rms = (vals: number[]) => (vals.length ? Math.sqrt(vals.reduce((a, x) => a + x * x, 0) / vals.length) : 0);
    const lo = Math.max(0, Math.round(peak.at) - 4), hi = Math.min(n - 1, Math.round(peak.at) + 4);
    const rxy: number[] = [], rz: number[] = [];
    for (let i = lo; i <= hi; i++) for (const [rawArr, smArr] of [[bat.handle, hS], [bat.toe, tS0]] as [Vec3[], Vec3[]][]) { rxy.push(rawArr[i][0] * s - smArr[i][0], rawArr[i][1] * s - smArr[i][1]); rz.push(rawArr[i][2] * s - smArr[i][2]); }
    const sigmaPos: Sigma = { xy: Math.max(rms(rxy) * 1.2, sg.xy * 0.7), z: Math.max(rms(rz) * 1.2, sg.z * 0.7) };
    const bh = clamp(Math.round(0.02 * fps), 1, 5);
    const sigmaV = Math.hypot(sigmaPos.xy, sigmaPos.xy, sigmaPos.z) / Math.sqrt(3) / (dt * Math.sqrt((bh * (bh + 1) * (2 * bh + 1)) / 3));
    // Refusal rules: the bat must be seen, sharp enough, and the right length, around the moment that matters.
    const window = (centre: number) => { const w = Math.max(2, Math.round(0.04 * fps)); const idx: number[] = []; for (let i = Math.max(0, Math.round(centre) - w); i <= Math.min(n - 1, Math.round(centre) + w); i++) idx.push(i); return idx; };
    const check = (centre: number): string | null => {
      const idx = window(centre);
      const conf = idx.reduce((a, i) => a + bat.conf[i], 0) / idx.length;
      const blur = idx.reduce((a, i) => a + bat.blur[i], 0) / idx.length;
      if (conf < BAT_LIMITS.minConfidence) return 'The bat was hidden or lost here, so the bat measures are not shown. Keep the bat clear of the body and in frame.';
      if (blur > BAT_LIMITS.maxBlurMetres) return 'The bat is too blurred here to place. A faster shutter or more light helps.';
      return null;
    };
    const expected = 0.85 * s;
    if (Math.abs(L / expected - 1) > BAT_LIMITS.lengthTolerance) batRefusal = 'The tracked bat is not the length of a bat, so the bat measures are not shown.';
    else batRefusal = check(peak.at);
    contact = peak.at;
    // The sub-frame fit: handle and toe as a rigid stick turning through contact, on the tracker's raw positions.
    {
      const sc = (arr: Vec3[]) => arr.map((q) => [q[0] * s, q[1] * s, q[2] * s] as Vec3);
      const scEnds = (e: [Vec3, Vec3]): [Vec3, Vec3] => [[e[0][0] * s, e[0][1] * s, e[0][2] * s], [e[1][0] * s, e[1][1] * s, e[1][2] * s]];
      const attempt = fitSwing({
        dt, handle: sc(bat.handle), toe: sc(bat.toe), conf: bat.conf, length: L, sweetShare: SWEET_SPOT, coarse: peak.at, noiseFloor: sg.xy,
        ball: bat && clip.ball ? clip.ball.map((b) => (b ? ([b[0] * s, b[1] * s, b[2] * s] as Vec3) : null)) : null,
        streak: bat.streak ? bat.streak.map((q) => ({ handle: scEnds(q.handle), toe: scEnds(q.toe) })) : null,
        exposure: bat.exposure,
      });
      // With the ball tracked the fit times the contact; without it the bat alone gives about a frame, no better than the corner already found.
      if (attempt && !attempt.atEdge && Number.isFinite(attempt.tc)) { swing = attempt; if (attempt.tcBall !== null) contact = attempt.tc; }
    }
    batFit = { pos: spot, handle: hS, toe: tS, spot, speed, sigmaPos, sigmaV, curve: peak.curvature, half: bh };
    events.contact = contact;
    contactSpeed = peak.value;
    const vpeak = peak.value;
    events.downswingStart = crossing(speed, Math.round(peak.at), 0, Math.max(SWING_SHARE * vpeak, SWING_FLOOR), false);
    events.followThroughEnd = crossing(speed, Math.round(peak.at), n - 1, Math.max(SWING_SHARE * vpeak, SWING_FLOOR), false);
  } else if (clip.bat) {
    batRefusal = 'The bat track does not match the video.';
  }

  // With a corner, the contact is timed from where the rising and falling lines meet; without one, from how far the flat top can slide before the speed drops by one sigma.
  const sigmaTc = swing && swing.tcBall !== null ? swing.sigmaTc : batFit ? (cornerSlope > 0 ? clamp((1.3 * Math.max(cornerRms, batFit.sigmaV * 0.5)) / cornerSlope, 0.15, 8) : clamp(Math.sqrt(batFit.sigmaV / Math.max(1e-6, batFit.curve)), 0.3, 8)) : 0;
  const tcFrames = batFit ? sigmaTc : 0;

  // 4. Backlift peak: the bat at its highest angle before the downswing.
  if (batFit && events.downswingStart !== null) {
    const el = batFit.handle.map((h, i) => batElevation(h, batFit!.toe[i]));
    const stop = Math.max(5, Math.floor(events.downswingStart));
    const pk = vertex(el, 0, stop, 2);
    // The very top is flat, so the event is when the bat first comes within the band of it.
    const top = crossing(el, 0, Math.round(pk.at), pk.value - BACKLIFT_BAND, true);
    events.backliftPeak = Math.round(pk.at) === 0 || el[0] >= pk.value - BACKLIFT_BAND ? 0 : top ?? pk.at;
  }

  // 5. Values at the events.
  const seriesOf = (g: (f: PoseFrame) => number | null): Series => S.map(g);
  const atEvent = (id: AccuracyId, g: (f: PoseFrame) => number | null, ids: number[], at: number, tFrames: number, unit: string, toTarget = 1, toValue = 1, extraSigma = 0, forceSource?: ErrorSource) => {
    const ser = seriesOf(g);
    const v = fitAt(ser, at, half);
    if (!v) return;
    const i = clamp(Math.round(at), 0, n - 1);
    const local = localSigma(clip.frames, smooth, at, ids, global);
    const p = frameSigma(g, S[i], ids, local);
    const timing = Math.abs(v.slope) * tFrames;
    const sigma = Math.hypot(p.sigma, timing, v.residual, extraSigma);
    put(id, v.value, unit, sigma * toTarget, toValue, at, forceSource ?? pickSource(p, local, { timing, sigma: p.sigma }), qualityAround(clip.quality, at, n));
  };

  if (contact !== null) {
    atEvent('batFrontKnee', (f) => frontKnee(f, hand), [side.frontHip, side.frontKnee, side.frontAnkle], contact, tcFrames, '°');
    atEvent('batBackKnee', (f) => backKnee(f, hand), [side.backHip, side.backKnee, side.backAnkle], contact, tcFrames, '°');
    atEvent('headOverFrontKnee', (f) => headOverKnee(f, hand), [0, side.frontKnee], contact, tcFrames, 'cm', 1, 1);
    const yawTerm = (deg: number) => deg;
    atEvent('hipOpenness', (f) => openness(f, hand, 'hip', axis), [side.frontHip, side.backHip], contact, tcFrames, '°', 1, 1, yawTerm(yawSigma), camera ? undefined : 'view');
    atEvent('shoulderOpenness', (f) => openness(f, hand, 'shoulder', axis), [side.frontShoulder, side.backShoulder], contact, tcFrames, '°', 1, 1, yawTerm(yawSigma), camera ? undefined : 'view');
    // Weight transfer: how far the centre of mass has moved between the feet since the stance.
    {
      const com = (f: PoseFrame) => shareOfBase(f, hand);
      const ser = seriesOf(com);
      const v = fitAt(ser, contact, half);
      const stance = ser.slice(0, baseLen).filter((x): x is number => x !== null);
      if (v && stance.length >= 3) {
        const i = clamp(Math.round(contact), 0, n - 1);
        const ids = [0, 11, 12, 23, 24, 25, 26, 15, 16, 27, 28];
        const local = localSigma(clip.frames, smooth, contact, ids, global);
        const p = frameSigma(com, S[i], ids, local);
        const p0 = frameSigma(com, S[Math.min(baseLen, n - 1)], ids, local);
        const sigma = Math.hypot(p.sigma, p0.sigma / Math.sqrt(baseLen), Math.abs(v.slope) * tcFrames, v.residual);
        put('weightTransfer', v.value - median(stance), 'pp', sigma, 1, contact, pickSource(p, local), qualityAround(clip.quality, contact, n));
      }
    }
    // Head stillness: how far the head has moved over the front foot between the landing and the contact.
    if (landing !== null && contact > landing + 1) {
      const hx = seriesOf((f) => headFromFoot(f, hand)[0]), hz = seriesOf((f) => headFromFoot(f, hand)[1]);
      const a = [fitAt(hx, landing, half), fitAt(hz, landing, half)], b = [fitAt(hx, contact, half), fitAt(hz, contact, half)];
      if (a[0] && a[1] && b[0] && b[1]) {
        const dx = b[0].value - a[0].value, dz = b[1].value - a[1].value;
        const drift = Math.hypot(dx, dz);
        const u: [number, number] = drift > 1e-6 ? [dx / drift, dz / drift] : [1, 0];
        const proj = (f: PoseFrame) => { const h = headFromFoot(f, hand); return h[0] * u[0] + h[1] * u[1]; };
        const ids = [0, side.frontAnkle];
        const i1 = clamp(Math.round(landing), 0, n - 1), i2 = clamp(Math.round(contact), 0, n - 1);
        const l1 = localSigma(clip.frames, smooth, landing, ids, global), l2 = localSigma(clip.frames, smooth, contact, ids, global);
        const p1 = frameSigma(proj, S[i1], ids, l1), p2 = frameSigma(proj, S[i2], ids, l2);
        const rate = Math.hypot(b[0].slope - a[0].slope * 0, b[1].slope);
        const rateL = Math.hypot(a[0].slope, a[1].slope);
        const sigma = Math.hypot(p1.sigma, p2.sigma, rate * tcFrames, rateL * landingSigmaFrames, a[0].residual, b[0].residual);
        put('headDrift', drift * 100, 'cm', sigma * 100, 1, contact, pickSource({ sigma, depthShare: (p1.depthShare + p2.depthShare) / 2 }, l2, { timing: rate * tcFrames, sigma: Math.hypot(p1.sigma, p2.sigma) }), qualityAround(clip.quality, contact, n));
      }
    }
  }

  // Stride: the gap between the ankles once the front foot is down.
  if (landing !== null) {
    // Read the stride a little after the landing (as far as the landing time is in doubt), when the foot is surely down and still.
    const from = Math.ceil(landing + clamp(landingSigmaFrames, 0, 0.08 * fps)) + 1, to = Math.min(n - 1, from + Math.max(2, Math.round(0.06 * fps)));
    const vals: number[] = [];
    for (let i = from; i <= to; i++) vals.push(strideOf(S[i]));
    if (vals.length >= 3) {
      const v = vals.reduce((a, b) => a + b, 0) / vals.length;
      const i = clamp(from, 0, n - 1);
      const local = localSigma(clip.frames, smooth, from, [27, 28], global);
      const p = frameSigma((f) => strideOf(f), S[i], [27, 28], local);
      const spread = Math.sqrt(vals.reduce((a, x) => a + (x - v) ** 2, 0) / Math.max(1, vals.length - 1));
      // In heavy noise the landing can be missed altogether, and the stride is then read in the air.
      const metres = Math.hypot(p.sigma / Math.sqrt(Math.min(vals.length, 4)), v * scaleSigma, spread / Math.sqrt(vals.length), v * 0.02 * snrPenalty);
      put('battingStride', v, 'm', (metres / v) * 100, v / 100, from, v * scaleSigma > p.sigma / 2 ? 'scale' : p.depthShare > 0.5 ? 'view' : 'jitter', qualityAround(clip.quality, from, n));
    }
  }

  // Trigger timing against the bowler's release, in frames. Needs the bowler in the clip.
  if (trig !== null && clip.bowlerRelease) {
    const rel = clip.bowlerRelease.time * fps;
    put('triggerTiming', trig - rel, 'frames', Math.hypot(trigSigmaFrames, clip.bowlerRelease.sigmaFrames), 1, trig, 'framerate', qualityAround(clip.quality, trig, n));
  }

  // 6. Bat metrics.
  const wantBat: AccuracyId[] = ['batPathAngle', 'attackAngle', 'batFaceTilt', 'batSpeed', 'backliftHeight', 'backliftDirection', 'shotClass'];
  if (!batFit || batRefusal) {
    for (const id of wantBat) refuse(id, batRefusal ?? 'The bat was not tracked in this clip.', batRefusal && batRefusal.includes('blurred') ? 'blur' : 'hidden');
  } else if (contact !== null) {
    const F = batFit;
    const h = F.half;
    const swingAny = swing as SwingFit | null;
    // The velocity measures come from the fit only where the ball timed the contact; otherwise from the bat's own speed corner, as before.
    const swingNow = swingAny && swingAny.tcBall !== null ? swingAny : null;
    const qualNow = qualityAround(clip.quality, contact, n);
    const noQualNow = { low: qualNow.low, filled: 0 };
    // The shot type from the bat's path and speed, with the chance that it is wrong taken from how far each is from its boundary.
    const emitShot = (pathDeg: number, kph: number, sigPath: number, sKph: number) => {
      const kind = classifyShot(pathDeg, kph);
      const pBoundary = Math.min(Math.abs(pathDeg - SHOT_RULE.crossBatDegrees), Math.abs(pathDeg + SHOT_RULE.crossBatDegrees));
      const pWrong = Math.min(1, Phi(-pBoundary / Math.max(1e-6, sigPath)) + Phi(-Math.abs(kph - SHOT_RULE.defenceSpeedKph) / Math.max(1e-6, sKph + 0.02 * kph)));
      const err = pWrong * 100;
      const g = gate('shotClass', err, camera ? 'jitter' : 'view');
      const alt: ShotClass | null = pathDeg > SHOT_RULE.crossBatDegrees - 12 && kind === 'drive' ? 'pull' : pathDeg < -SHOT_RULE.crossBatDegrees + 12 && kind === 'drive' ? 'cut' : kind === 'pull' && pathDeg < SHOT_RULE.crossBatDegrees + 12 ? 'drive' : kind === 'cut' && pathDeg > -SHOT_RULE.crossBatDegrees - 12 ? 'drive' : null;
      measures.shotClass = {
        id: 'shotClass', value: g.tier === 'withheld' ? null : SHOT_INDEX.indexOf(kind), raw: SHOT_INDEX.indexOf(kind), valueUnit: '%',
        halfWidth: err, error: err, tier: g.tier, reason: g.reason, source: camera ? 'jitter' : 'view', frame: Math.round(contact!),
        detail: g.tier === 'withheld' ? null : g.tier === 'range' && alt ? `${kind} or ${alt}` : kind,
      };
    };
    if (swingNow) {
      // Read from the fitted swing at the fitted contact time, with the fit's own covariance and the contact time's uncertainty carried through.
      const vel = swingNow.state(0).sweetVel;
      const bp = batPath(vel, axis);
      if (bp) {
        // The bat's own speed corner reads low and the fit reads low where its run-up is short; with the contact timed by the ball, the higher of the two is the better guess.
        const sp = Math.max(Math.hypot(vel[0], vel[1], vel[2]), contactSpeed ?? 0);
        const sigPathFit = swingNow.sigma((st) => batPath(st.sweetVel, axis)?.path ?? null, true);
        const sigAttack = swingNow.sigma((st) => batPath(st.sweetVel, axis)?.attack ?? null);
        const sigSpeed = swingNow.sigma((st) => Math.hypot(st.sweetVel[0], st.sweetVel[1], st.sweetVel[2]));
        const src: ErrorSource = !camera ? 'view' : swingNow.sigmaTc > 1 ? 'framerate' : 'jitter';
        const sigPath = Math.hypot(sigPathFit, yawSigma);
        put('batPathAngle', bp.path, '°', sigPath, 1, contact, camera ? src : 'view', noQualNow);
        put('attackAngle', bp.attack, '°', sigAttack, 1, contact, src, noQualNow);
        const kph = sp * 3.6;
        put('batSpeed', kph, 'kph', (Math.hypot(sigSpeed, sp * scaleSigma) / sp) * 100, kph / 100, contact, sp * scaleSigma > sigSpeed ? 'scale' : src, noQualNow);
        emitShot(bp.path, kph, sigPath, sigSpeed * 3.6);
      }
    }
    if (swingAny) {
      // The face of the blade: from the two edges, not the stick. It needs both edges seen (the blade not edge-on to the camera).
      const blade = clip.bat?.blade;
      if (!blade) {
        refuse('batFaceTilt', 'The edges of the blade were not tracked, so the face of the bat is not shown. A stick alone cannot give it.', 'hidden');
      } else {
        const sc = (arr: Vec3[]) => arr.map((q) => [q[0] * s, q[1] * s, q[2] * s] as Vec3);
        const rf = fitRoll(swingAny, { a: sc(blade.a), b: sc(blade.b), conf: blade.conf }, BAT_LIMITS.minConfidence, F.sigmaPos.xy);
        if (!rf || rf.visible < 0.6) refuse('batFaceTilt', 'The face of the blade is edge-on to the camera here, so it is not shown. Film from behind the batter, down the pitch.', 'view');
        else put('batFaceTilt', rf.valueDegrees, '°', rf.sigmaDegrees, 1, contact, rf.visible < 0.8 ? 'view' : swingAny.sigmaTc > 1 ? 'framerate' : 'jitter', noQualNow);
      }
    }
    const comp = (a: number) => fitAt(F.spot.map((p) => p[a]), contact!, h);
    const fx = comp(0), fy = comp(1), fz = comp(2);
    if (!swingNow && fx && fy && fz) {
      const vel: Vec3 = [fx.slope / dt, fy.slope / dt, fz.slope / dt];
      const velAt = (t: number): Vec3 | null => { const a = [0, 1, 2].map((q) => fitAt(F.spot.map((p) => p[q]), t, h)); return a.every(Boolean) ? [a[0]!.slope / dt, a[1]!.slope / dt, a[2]!.slope / dt] : null; };
      const vA = velAt(contact - 1), vB = velAt(contact + 1);
      const wrap = (d: number) => ((d + 540) % 360) - 180;
      const rate = (key: 'path' | 'attack') => { const a = vA && batPath(vA, axis), b = vB && batPath(vB, axis); return a && b ? Math.abs(wrap(b[key] - a[key])) / 2 : 0; };
      const sp = contactSpeed ?? Math.hypot(...vel);
      const sigV = [F.sigmaV, F.sigmaV, F.sigmaV * (F.sigmaPos.z / Math.max(1e-9, F.sigmaPos.xy))];
      const dirOf = (x: number[]) => batPath([x[0], x[1], x[2]], axis);
      const pathP = numSigma((x) => dirOf(x)?.path ?? null, vel, sigV);
      const atkP = numSigma((x) => dirOf(x)?.attack ?? null, vel, sigV);
      const bp = dirOf(vel);
      const qual = qualityAround(clip.quality, contact, n);
      const noQual = { low: qual.low, filled: 0 };
      if (bp) {
        const sigPath = Math.hypot(pathP.sigma, yawSigma, rate('path') * tcFrames);
        put('batPathAngle', bp.path, '°', sigPath, 1, contact, camera ? pickSource(pathP, F.sigmaPos) : 'view', noQual);
        // Without the ball the contact is only as good as the bat's own corner, to about a frame, and the angle turns fast through it.
        put('attackAngle', bp.attack, '°', Math.hypot(atkP.sigma, rate('attack') * tcFrames), 1, contact, 'ball', noQual);
        // Speed: the sigma on the length of the velocity, the allowance for not landing exactly on the peak, and the scale.
        const sSp = numSigma((x) => Math.hypot(x[0], x[1], x[2]), vel, sigV);
        const total = Math.hypot(sSp.sigma, 1.5 * cornerRms, sp * scaleSigma);
        const kph = sp * 3.6;
        put('batSpeed', kph, 'kph', (total / sp) * 100, kph / 100, contact, sp * scaleSigma > sSp.sigma ? 'scale' : sSp.depthShare > 0.5 ? 'view' : 'ball', noQual);
        emitShot(bp.path, kph, sigPath, (sSp.sigma / sp) * kph);
      }
    }
    if (!swingAny) refuse('batFaceTilt', 'The swing could not be fitted well enough to read the face of the bat.', 'jitter');
    // Backlift: the bat's angle above the horizontal and which way it points, at its highest.
    if (events.backliftPeak !== null) {
      const at = events.backliftPeak;
      const why = (() => { const w = Math.max(2, Math.round(0.04 * fps)); let conf = 0, blur = 0, c = 0; for (let j = Math.max(0, Math.round(at) - w); j <= Math.min(n - 1, Math.round(at) + w); j++) { conf += bat!.conf[j]; blur += bat!.blur[j]; c++; } return conf / c < BAT_LIMITS.minConfidence ? ['The bat was hidden at the top of the backlift, so the backlift is not shown.', 'hidden'] as const : blur / c > BAT_LIMITS.maxBlurMetres ? ['The bat is too blurred at the top of the backlift to place.', 'blur'] as const : null; })();
      if (why) { refuse('backliftHeight', why[0], why[1]); refuse('backliftDirection', why[0], why[1]); }
      else {
        const hh = [0, 1, 2].map((a) => fitAt(F.handle.map((p) => p[a]), at, h)?.value ?? NaN);
        const tt = [0, 1, 2].map((a) => fitAt(F.toe.map((p) => p[a]), at, h)?.value ?? NaN);
        if ([...hh, ...tt].every(Number.isFinite)) {
          const sig = [F.sigmaPos.xy, F.sigmaPos.xy, F.sigmaPos.z, F.sigmaPos.xy, F.sigmaPos.xy, F.sigmaPos.z];
          const x = [...hh, ...tt];
          const eg = (v: number[]) => batElevation([v[0], v[1], v[2]], [v[3], v[4], v[5]]);
          const dg = (v: number[]) => batDirection([v[0], v[1], v[2]], [v[3], v[4], v[5]], axis);
          const pe = numSigma(eg, x, sig), pd = numSigma(dg, x, sig);
          const dir = dg(x);
          put('backliftHeight', eg(x), '°', pe.sigma, 1, at, pickSource(pe, F.sigmaPos), qualityAround(clip.quality, at, n));
          if (dir !== null) put('backliftDirection', dir, '°', Math.hypot(pd.sigma, yawSigma), 1, at, camera ? pickSource(pd, F.sigmaPos) : 'view', qualityAround(clip.quality, at, n));
        }
      }
    }
  }

  const SHOTS = ['drive', 'pull', 'cut', 'defence'] as const;
  const sm = measures.shotClass;
  const shot = sm && Number.isFinite(sm.raw) ? { kind: SHOTS[sm.raw], alt: sm.tier === 'range' && sm.detail?.includes(' or ') ? (sm.detail.split(' or ')[1] as ShotClass) : null } : null;
  return { ok: true, measures, fps, camera, events, bat: { used: !!batFit && !batRefusal, refusal: batRefusal }, shot };
}
