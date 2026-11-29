import { detectKeyFrames, LM, sideFor } from '../action-change/events';
import { clipCoverage, clipFps, featureSeries } from '../action-change/metrics';
import { median } from '../action-change/geometry';
import { MIN_COVERAGE, MIN_FPS, type PoseClip, type PoseFrame, type Vec3 } from '../action-change/types';
import { CALIBRATION, type Calibration } from './calibration';
import { estimateCamera, scaleFactor, scaleFrames, type CameraEstimate, type StumpsView } from './camera';
import { fitAt, fitHinge, kinkValue, rtsSmooth } from './filters';
import { gate, type ErrorSource, type Tier } from './gate';
import { boneLengths, constrainLimbs, limbWander } from './limbs';
import { ACCURACY_TARGETS, type AccuracyId } from './targets';
import { jointAngleSigma, lineAzimuthSigma, sideBendSigma, separationSigma, Z90, type Sigma } from './uncertainty';

/** A pose clip plus what the picture shows of the stumps, when they were in frame. */
export type AccuracyClip = PoseClip & { stumps?: StumpsView | null };

export type Measure = {
  id: AccuracyId;
  /** In `valueUnit`. Present for tiers 'value' and 'range'. */
  value: number | null;
  /** The measured number whatever the gate says. For validation only: never show it. */
  raw: number;
  valueUnit: string;
  /** Calibrated 90% half-width, in `valueUnit`. */
  halfWidth: number;
  /** The same half-width in the unit the target is set in (degrees, centimetres or percent). */
  error: number;
  tier: Tier;
  reason: string | null;
  source: ErrorSource;
  frame: number | null;
  /** Extra words for measures that are not a number, such as the shot type. */
  detail?: string | null;
};

export type MeasureResult =
  | { ok: false; reason: string }
  | { ok: true; measures: Partial<Record<AccuracyId, Measure>>; fps: number; camera: CameraEstimate | null; wander: number; events: { backFootContact: number; frontFootContact: number; release: number } };

const LANDMARKS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
/**
 * Scale error of the whole skeleton, one sigma, as a share of a length: small with the stumps to set it, larger without.
 * The 0.75% with stumps is an ASSUMPTION for real footage (lens distortion and where the stumps are marked are not
 * modelled in the synthetic set, which corrects a 2% size error to well under 0.5%). It is the first number to replace
 * with a measured one.
 */
const SCALE_SIGMA = { stumps: 0.0075, none: 0.05 };
/** Footage is read to a fraction of a frame; this is the timing error left after the refinement, in frames. */
const TIMING_FRAMES = 0.35;

const r1 = (v: number) => Math.round(v * 10) / 10;
type Series = (number | null)[];

export function mad(values: number[]): number {
  if (values.length < 5) return 0;
  const m = median(values);
  return 1.4826 * median(values.map((v) => Math.abs(v - m)));
}

/** Noise of the pose model on this clip, one sigma, from the second differences of the quiet landmarks. */
export function globalSigma(frames: PoseFrame[]): Sigma {
  const perAxis: number[][] = [[], [], []];
  for (const k of LANDMARKS) {
    for (let axis = 0; axis < 3; axis++) {
      const d2: number[] = [];
      for (let i = 1; i < frames.length - 1; i++) d2.push(frames[i - 1][k][axis] - 2 * frames[i][k][axis] + frames[i + 1][k][axis]);
      perAxis[axis].push(mad(d2) / Math.sqrt(6));
    }
  }
  const m = (v: number[]) => (v.length ? median(v) : 0.01);
  return { xy: Math.min(0.05, Math.max(0.002, (m(perAxis[0]) + m(perAxis[1])) / 2)), z: Math.min(0.15, Math.max(0.002, m(perAxis[2]))) };
}

/** Smooths every landmark that the metrics use. The filter follows fast moves, so the release is not flattened. */
export function smoothFrames(frames: PoseFrame[], dt: number, s: Sigma, ids: readonly number[] = LANDMARKS): PoseFrame[] {
  const out = frames.map((f) => f.map((p) => [...p] as Vec3));
  for (const k of ids) {
    for (let axis = 0; axis < 3; axis++) {
      const series = frames.map((f) => f[k][axis]);
      const sm = rtsSmooth(series, dt, axis === 2 ? s.z : s.xy);
      for (let i = 0; i < frames.length; i++) out[i][k][axis] = sm[i];
    }
  }
  return out;
}

/** What the model's noise looked like around one moment: the spread of raw minus smoothed, over that stretch of frames. */
export function localSigma(raw: PoseFrame[], smooth: PoseFrame[], centre: number, ids: number[], global: Sigma, half = 3): Sigma {
  const xy: number[] = [];
  const z: number[] = [];
  for (let i = Math.max(0, Math.round(centre) - half); i <= Math.min(raw.length - 1, Math.round(centre) + half); i++) {
    for (const k of ids) {
      xy.push(raw[i][k][0] - smooth[i][k][0], raw[i][k][1] - smooth[i][k][1]);
      z.push(raw[i][k][2] - smooth[i][k][2]);
    }
  }
  const rms = (v: number[]) => (v.length ? Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length) : 0);
  // The smoother soaks up some of the noise, so the residual reads low. 1.2 puts it back; calibration does the rest.
  return { xy: Math.max(rms(xy) * 1.2, global.xy * 0.7), z: Math.max(rms(z) * 1.2, global.z * 0.7) };
}

export function qualityAround(quality: string | null | undefined, centre: number, n: number, half = 3): { low: number; filled: number } {
  if (!quality || quality.length !== n) return { low: 0, filled: 0 };
  let low = 0, filled = 0, count = 0;
  for (let i = Math.max(0, Math.round(centre) - half); i <= Math.min(n - 1, Math.round(centre) + half); i++) {
    count++;
    if (quality[i] === 'l') low++;
    else if (quality[i] === 'f') filled++;
  }
  return { low: low / Math.max(1, count), filled: filled / Math.max(1, count) };
}

function parabolaVertex(y: Series, i: number): number {
  const a = y[i - 1], b = y[i], c = y[i + 1];
  if (a === null || b === null || c === null || a === undefined || c === undefined) return i;
  const den = a - 2 * b + c;
  if (Math.abs(den) < 1e-12) return i;
  return i + Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / den));
}

type Timing = { B: number; F: number; R: number; /** One-sigma error of the release time, in frames. */ releaseSigma: number };

/**
 * When the bowling arm is vertical, in frames, with its one-sigma error. The shoulder-to-wrist line is projected on
 * the ground along the direction the arm swings; that component runs from negative to positive as the arm comes over
 * the top, and a straight line fitted to it near zero gives the moment it crosses.
 */
function armVertical(raw: PoseFrame[], side: ReturnType<typeof sideFor>, around: number, fps: number, posSigma: number): { time: number; sigma: number } {
  const half = Math.max(3, Math.round(0.12 * fps));
  const lo = Math.max(0, around - half), hi = Math.min(raw.length - 1, around + half);
  const h = (i: number) => [raw[i][side.wrist][0] - raw[i][side.shoulder][0], raw[i][side.wrist][2] - raw[i][side.shoulder][2]];
  // The direction the arm swings in is the main direction of the horizontal offset over the window.
  let sxx = 0, sxz = 0, szz = 0;
  for (let i = lo; i <= hi; i++) { const [x, z] = h(i); sxx += x * x; sxz += x * z; szz += z * z; }
  const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz);
  const d = [Math.cos(ang), Math.sin(ang)];
  const comp = (i: number) => { const [x, z] = h(i); return x * d[0] + z * d[1]; };
  // Orient it to rise with time.
  const sign = comp(hi) >= comp(lo) ? 1 : -1;
  const y = (i: number) => sign * comp(i);
  // The crossing nearest the detected release: the two frames either side of zero, joined by a straight line.
  // A line over a longer stretch would be pulled off by the arm slowing after release.
  let best = -1;
  for (let i = lo + 1; i <= hi; i++) {
    if (y(i - 1) < 0 && y(i) >= 0 && (best < 0 || Math.abs(i - around) < Math.abs(best - around))) best = i;
  }
  if (best < 0) return { time: around, sigma: 4 };
  const slope = y(best) - y(best - 1);
  const time = best - 1 + -y(best - 1) / slope;
  // Each end of the line is out by about the pose noise; the arm moves `slope` per frame there.
  return { time, sigma: clamp((Math.SQRT2 * posSigma) / Math.max(1e-6, slope), 0.2, 8) };
}

/** Event frames to a fraction of a frame: the release as the peak of a parabola, the contacts where the ankle reaches the ground. */
function refine(S: PoseFrame[], raw: PoseFrame[], hand: PoseClip['hand'], key: { backFootContact: number; frontFootContact: number; release: number }, fps: number, posSigma: number): Timing {
  const reach = Math.max(3, Math.round(0.08 * fps));
  const side = sideFor(hand);
  const wristY: Series = S.map((f) => f[side.wrist][1]);
  const { time: R, sigma: releaseSigma } = armVertical(S, side, key.release, fps, posSigma);
  // Landings are read from the raw ankle heights: smoothing would blur the moment the foot stops.
  // Landings are read from the raw ankle heights, because smoothing would blur the moment the foot stops. The front
  // foot's height is taken above the back foot, which is still on the ground, so the hips rising and falling drop out.
  // The back foot has no such partner (the front foot is in the air), so its own height is used; the hips are level then.
  const y = (idx: number) => raw.map((f) => f[idx][1]);
  const frontAbove = y(side.frontAnkle).map((v, i) => v - raw[i][side.backAnkle][1]);
  const landingF = fitHinge(frontAbove, key.frontFootContact - reach, key.frontFootContact + reach);
  const F = landingF && Math.abs(landingF.time - key.frontFootContact) <= reach ? landingF.time : key.frontFootContact;
  const gap = Math.max(4, Math.min(reach, key.frontFootContact - key.backFootContact - 1));
  const landingB = fitHinge(y(side.backAnkle), key.backFootContact - reach, key.backFootContact + gap);
  const B = landingB && Math.abs(landingB.time - key.backFootContact) <= reach ? landingB.time : key.backFootContact;
  return { B, F, R, releaseSigma };
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Measures every SHIFTUP metric from one clip, with a predicted error for each and a hard gate on it.
 *
 * The error is the half-width of the range that should hold the true value 90% of the time. It is built from the
 * pose model's own noise on this clip, how that noise reaches each angle given the camera view, the frame rate
 * and the quality of the frames at the moment, then multiplied by a calibration factor (see calibration.ts).
 */
export function measureClip(clip: AccuracyClip, calibration: Calibration = CALIBRATION): MeasureResult {
  const n = clip.frames.length;
  if (n < 15 || clip.times.length !== n) return { ok: false, reason: 'That clip has too few frames to measure.' };
  const fps = clipFps(clip.times);
  if (fps < MIN_FPS) return { ok: false, reason: 'The frame rate is too low to find the release and foot contacts.' };
  const coverage = clipCoverage(clip);
  if (coverage === null) return { ok: false, reason: 'This clip has no pose quality score, so it cannot be used.' };
  if (coverage < MIN_COVERAGE) return { ok: false, reason: 'The camera saw too little of the action in this clip. Film with your whole body in frame.' };
  const dt = 1 / fps;

  // 1. Smooth, then hold every bone to this player's own length, then fix the size from the stumps.
  const global = globalSigma(clip.frames);
  const smooth = smoothFrames(clip.frames, dt, global);
  const usable = [...Array(n)].map((_, i) => !clip.quality || clip.quality.length !== n || clip.quality[i] !== 'f');
  const lengths = boneLengths(smooth, usable);
  const wander = limbWander(smooth, lengths, usable);
  const camera = estimateCamera(clip.stumps);
  const s = camera ? scaleFactor(smooth, clip.hipTrack?.trunkPx, camera.metresPerPixel) : 1;
  const S = scaleFrames(constrainLimbs(smooth, lengths), s);
  const scaleSigma = camera ? SCALE_SIGMA.stumps : SCALE_SIGMA.none;

  // 2. Events, to a fraction of a frame.
  const events = detectKeyFrames(S, clip.hand, fps);
  if (!events.ok) return { ok: false, reason: events.reason };
  const t = refine(S, clip.frames, clip.hand, events.keyFrames, fps, Math.hypot(global.xy, global.z) / 2);
  const key = events.keyFrames;

  const { series, shoulderAz } = featureSeries(S, clip.hand);
  const half = clamp(Math.round(0.02 * fps), 1, 3);
  const read = (ser: Series, at: number) => fitAt(ser, at, half);
  // Smoothing blunts the corner at a landing, so the values at a landing come from the frames before smoothing
  // (with the bone lengths and the scale applied), read with two straight lines that meet at the landing.
  const Sraw = scaleFrames(constrainLimbs(clip.frames, lengths), s);
  const rawSeries = featureSeries(Sraw, clip.hand).series;
  const kinkHalf = Math.max(2, Math.round(0.05 * fps));
  const readKink = (ser: Series, at: number): ReturnType<typeof fitAt> => kinkValue(ser, at, kinkHalf) ?? fitAt(ser, at, 1);
  const side = sideFor(clip.hand);
  const k = (id: AccuracyId) => calibration.k[id] ?? 1;

  const measures: Partial<Record<AccuracyId, Measure>> = {};
  const put = (
    id: AccuracyId, value: number, valueUnit: string, errorTarget: number, toValueUnit: number, frame: number,
    source: ErrorSource, qual: { low: number; filled: number },
  ) => {
    const inflation = 1 + 1.0 * qual.low + 2.5 * qual.filled;
    const error = Z90 * k(id) * inflation * errorTarget;
    const src: ErrorSource = qual.filled > 0.3 || qual.low > 0.4 ? 'hidden' : source;
    const g = gate(id, error, src);
    measures[id] = {
      id, value: g.tier === 'withheld' ? null : value, raw: value, valueUnit,
      halfWidth: error * toValueUnit, error, tier: g.tier, reason: g.reason, source: src, frame: Math.round(frame),
    };
  };

  /** Chooses what limited an angle: the camera view, the frame rate, or the model's own jitter on this clip. */
  const angleSource = (depthShare: number, timing: number, sigma: number, local: Sigma): ErrorSource => {
    if (timing > sigma && timing > 0) return 'framerate';
    if (depthShare > 0.5) return 'view';
    return local.xy > global.xy * 1.6 ? 'blur' : 'jitter';
  };
  const sigmaT = (TIMING_FRAMES / fps);
  // The release is the moment the bowling arm is vertical. The arm crosses vertical fast, so it can be timed closely.
  const sigmaTR = t.releaseSigma / fps;

  // Knee angle at front-foot contact and at release.
  for (const [id, at] of [['frontKneeAtFootContact', t.F], ['frontKneeAtRelease', t.R]] as const) {
    const v = (at === t.F ? readKink(rawSeries.frontKnee, at) : read(series.frontKnee, at));
    if (!v) continue;
    const i = Math.round(at);
    const local = localSigma(clip.frames, smooth, at, [side.frontHip, side.frontKnee, side.frontAnkle], global);
    const p = jointAngleSigma(S[i][side.frontHip], S[i][side.frontKnee], S[i][side.frontAnkle], local);
    const timing = Math.abs(v.slope) * fps * (at === t.R ? sigmaTR : sigmaT); // slope is per frame
    const sigma = Math.hypot(p.sigma, timing, v.residual);
    put(id, v.value, '°', sigma, 1, at, angleSource(p.depthShare, timing, p.sigma, local), qualityAround(clip.quality, at, n));
  }

  // Trunk side-bend at release.
  {
    const v = read(series.trunkSideBend, t.R);
    if (v) {
      const i = Math.round(t.R);
      const local = localSigma(clip.frames, smooth, t.R, [11, 12, 23, 24], global);
      const f = S[i];
      const trunk = Math.hypot((f[11][0] + f[12][0] - f[23][0] - f[24][0]) / 2, (f[11][1] + f[12][1] - f[23][1] - f[24][1]) / 2, (f[11][2] + f[12][2] - f[23][2] - f[24][2]) / 2);
      const p = sideBendSigma(f[LM.lHip], f[LM.rHip], trunk, local);
      const timing = Math.abs(v.slope) * fps * sigmaTR;
      put('trunkSideBendAtRelease', v.value, '°', Math.hypot(p.sigma, timing, v.residual), 1, t.R, angleSource(p.depthShare, timing, p.sigma, local), qualityAround(clip.quality, t.R, n));
    }
  }

  // Hip-shoulder separation at back-foot contact.
  {
    const v = readKink(rawSeries.shoulderHipSeparation, t.B);
    if (v) {
      const i = Math.round(t.B);
      const local = localSigma(clip.frames, smooth, t.B, [11, 12, 23, 24], global);
      const f = S[i];
      const a = lineAzimuthSigma(f[LM.lShoulder], f[LM.rShoulder], local);
      const b = lineAzimuthSigma(f[LM.lHip], f[LM.rHip], local);
      const p = Math.hypot(a.sigma, b.sigma);
      const depthShare = (a.depthShare * a.sigma ** 2 + b.depthShare * b.sigma ** 2) / (a.sigma ** 2 + b.sigma ** 2);
      const timing = Math.abs(v.slope) * fps * sigmaT;
      put('hipShoulderSeparation', v.value, '°', Math.hypot(p, timing, v.residual), 1, t.B, angleSource(depthShare, timing, p, local), qualityAround(clip.quality, t.B, n));
    }
  }

  // Counter-rotation: how much further the shoulders wind back between back-foot contact and front-foot contact.
  {
    const sh = shoulderAz;
    const atR = read(sh, t.R)?.value;
    const atF = read(sh, t.F)?.value;
    if (atR !== undefined && atF !== undefined && Math.abs(atR - atF) >= 10) {
      const dir = Math.sign(atR - atF);
      const wound = (i: number): number | null => { const v = read(sh, i)?.value; return v === undefined ? null : -dir * (v - atR); };
      const start = wound(t.B);
      const series2: Series = sh.map((_, i) => (i >= Math.floor(t.B) - 1 && i <= Math.ceil(t.F) + 1 ? wound(i) : null));
      let pk = Math.round(t.B);
      for (let i = Math.ceil(t.B); i <= Math.floor(t.F); i++) if ((series2[i] ?? -1e9) > (series2[pk] ?? -1e9)) pk = i;
      const vertex = pk > 0 && pk < n - 1 ? parabolaVertex(series2, pk) : pk;
      const peak = Math.abs(vertex - pk) < 0.51 ? (read(series2, vertex)?.value ?? series2[pk]) : series2[pk];
      if (start !== null && peak !== null && peak !== undefined) {
        const iB = Math.round(t.B), iP = pk;
        const local = localSigma(clip.frames, smooth, (t.B + t.F) / 2, [11, 12], global, Math.max(3, Math.round((t.F - t.B) / 2)));
        const a = lineAzimuthSigma(S[iB][LM.lShoulder], S[iB][LM.rShoulder], local);
        const b = lineAzimuthSigma(S[iP][LM.lShoulder], S[iP][LM.rShoulder], local);
        const p = Math.hypot(a.sigma, b.sigma);
        const depthShare = (a.depthShare + b.depthShare) / 2;
        const timing = (Math.abs(series2[Math.min(n - 1, pk + 1)]! - series2[Math.max(0, pk - 1)]!) / 2) * sigmaT * fps;
        put('counterRotation', Math.max(0, peak - start), '°', Math.hypot(p, Number.isFinite(timing) ? timing : 0), 1, pk, angleSource(depthShare, 0, p, local), qualityAround(clip.quality, pk, n));
      }
    }
  }

  // Release height: the bowling wrist above the lowest part of the feet, at the top of the arm.
  {
    const v = read(series.wristHeight, t.R);
    if (v) {
      const local = localSigma(clip.frames, smooth, t.R, [side.wrist, 27, 28, 29, 30, 31, 32], global);
      const hMetres = Math.hypot(local.xy / 1.5, local.xy / 1.5, v.residual) ;
      const err = Math.hypot(hMetres, v.value * scaleSigma);
      put('releaseHeight', v.value * 100, 'cm', err * 100, 1, t.R, v.value * scaleSigma > hMetres ? 'scale' : local.xy > global.xy * 1.6 ? 'blur' : 'jitter', qualityAround(clip.quality, t.R, n));
    }
  }

  // Stride length: the gap between the ankles on the ground at front-foot contact.
  {
    const stride: Series = Sraw.map((f) => Math.hypot(f[27][0] - f[28][0], f[27][2] - f[28][2]));
    const v = readKink(stride, t.F);
    if (v && v.value > 0.2) {
      const i = Math.round(t.F);
      const local = localSigma(clip.frames, smooth, t.F, [27, 28], global);
      const p = separationSigma(S[i][27], S[i][28], local);
      const timing = Math.abs(v.slope) * fps * sigmaT;
      const metres = Math.hypot(p.sigma / 1.4, timing, v.residual, v.value * scaleSigma);
      const src: ErrorSource = v.value * scaleSigma > p.sigma / 1.4 ? 'scale' : p.depthShare > 0.5 ? 'view' : 'jitter';
      put('strideLength', v.value, 'm', (metres / v.value) * 100, v.value / 100, t.F, src, qualityAround(clip.quality, t.F, n));
    }
  }

  // Run-up arm width and run-up speed need a run-up long enough to read.
  const gatherStart = Math.max(0, Math.round(t.B) - Math.round(0.3 * fps));
  if ((gatherStart - 1) / fps >= 0.4) {
    const vals = series.armWidth.slice(0, gatherStart).filter((x): x is number => x !== null);
    if (vals.length >= 5) {
      const shoulderWidth = median(S.slice(0, gatherStart).map((f) => Math.hypot(f[12][0] - f[11][0], f[12][1] - f[11][1], f[12][2] - f[11][2])));
      const widthCm = (vals.reduce((a, b) => a + b, 0) / vals.length) * shoulderWidth * 100;
      const local = localSigma(clip.frames, smooth, gatherStart / 2, [11, 12, 15, 16, 23, 24], global, Math.max(3, Math.round(gatherStart / 2)));
      const neff = Math.min(vals.length, 6);
      const err = Math.hypot(Math.sqrt(local.xy ** 2 + local.z ** 2) / Math.sqrt(neff), (widthCm / 100) * scaleSigma) * 100;
      put('runUpArmWidth', widthCm, 'cm', err, 1, gatherStart / 2, local.z > local.xy * 1.5 ? 'view' : 'jitter', qualityAround(clip.quality, gatherStart / 2, n, Math.round(gatherStart / 2)));
    }
    const sp = approach(clip, S, camera, Math.max(0, gatherStart - Math.round(0.5 * fps)), gatherStart - 1, scaleSigma);
    if (sp) put('approachSpeed', sp.kph, 'kph', sp.errorPercent, sp.kph / 100, gatherStart / 2, sp.source, { low: 0, filled: 0 });
  }

  // Release speed comes from the ball track (#204), with its own range. It is passed through, not re-estimated.
  if (clip.speed && clip.speed.confidence !== 'none' && clip.speed.kph > 0) {
    const half95 = Math.max(0.3, (clip.speed.high - clip.speed.low) / 2);
    const half90 = half95 * (Z90 / 1.96);
    put('releaseSpeed', clip.speed.kph, 'kph', (half90 / clip.speed.kph) * 100 / Z90, clip.speed.kph / 100, t.R, 'jitter', { low: 0, filled: 0 });
  }

  return { ok: true, measures, fps, camera, wander, events: { backFootContact: t.B, frontFootContact: t.F, release: t.R } };
}

/** Run-up speed from the hip track. The stumps give the scale along the pitch and allow for the camera angle. */
function approach(clip: AccuracyClip, S: PoseFrame[], camera: CameraEstimate | null, from: number, to: number, scaleSigma: number): { kph: number; errorPercent: number; source: ErrorSource } | null {
  const track = clip.hipTrack;
  const n = clip.frames.length;
  if (!track || !track.steadyCamera || track.hip.length !== n || track.trunkPx.length !== n) return null;
  const a = Math.max(0, from), b = Math.min(n - 1, to);
  if (b - a < 4) return null;
  const k = Math.min(3, Math.floor((b - a + 1) / 2));
  const avg = (lo: number, hi: number) => {
    let x = 0, y = 0;
    for (let i = lo; i <= hi; i++) { x += track.hip[i].x; y += track.hip[i].y; }
    const c = hi - lo + 1;
    return { x: x / c, y: y / c, t: (clip.times[lo] + clip.times[hi]) / 2 };
  };
  const first = avg(a, a + k - 1), last = avg(b - k + 1, b);
  const dtv = last.t - first.t;
  if (dtv <= 0.1) return null;
  const xs = track.hip.map((p) => p.x);
  const d2 = xs.slice(1, -1).map((_, i) => xs[i] - 2 * xs[i + 1] + xs[i + 2]);
  const pxSigma = Math.max(0.5, mad(d2) / Math.sqrt(6));
  let metresPerPx: number, distancePx: number, relative: number, source: ErrorSource;
  if (camera) {
    // Along the pitch only, at the scale the stumps set; the sideways drift on screen is noise, not running.
    metresPerPx = camera.metresPerPixelAlongPitch;
    distancePx = Math.abs(last.x - first.x);
    relative = Math.hypot(scaleSigma, 0.01 * (1 + Math.tan((camera.yawDegrees * Math.PI) / 180)));
    source = 'jitter';
  } else {
    const m: number[] = [], p: number[] = [];
    for (let i = a; i <= b; i++) {
      const f = S[i];
      m.push(Math.hypot((f[11][0] + f[12][0] - f[23][0] - f[24][0]) / 2, (f[11][1] + f[12][1] - f[23][1] - f[24][1]) / 2, (f[11][2] + f[12][2] - f[23][2] - f[24][2]) / 2));
      p.push(track.trunkPx[i]);
    }
    metresPerPx = median(m) / median(p);
    distancePx = Math.hypot(last.x - first.x, last.y - first.y);
    // Without the stumps the angle of the camera to the run-up is unknown: a run-up filmed at 35 degrees reads 18% slow, and one filmed at 80 degrees reads 83% slow, so no value is given.
    relative = 0.6;
    source = 'scale';
  }
  const metres = distancePx * metresPerPx;
  const speed = metres / dtv;
  if (!(speed > 0)) return null;
  const abs = Math.hypot((pxSigma * Math.sqrt(2 / k) * metresPerPx) / dtv, speed * relative);
  return { kph: speed * 3.6, errorPercent: (abs / speed) * 100, source };
}

export function targetFor(id: AccuracyId): number | null { return ACCURACY_TARGETS[id].target; }
export { r1 };
