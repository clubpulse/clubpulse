import { angleAt, azimuth, DEG, distanceToLine, length, mean, median, mid, sub, unwrapSeries, wrap } from './geometry';
import { detectKeyFrames, LM, sideFor } from './events';
import {
  MIN_COVERAGE, MIN_FPS, PHASES,
  type ClipSummary, type Feature, type MetricId, type MetricValue, type Phase, type PhaseProfile, type PoseClip, type PoseFrame, type SummarisedClip,
} from './types';

/**
 * How far each number can be out because of the pose model alone, one sigma, before the clip's own
 * jitter and image quality are added. These are set from reasoning about single-camera pose error, not
 * from a validation study. They decide how big a change must be before it counts as real.
 */
export const NOISE_FLOOR: Record<MetricId, number> = {
  runUpArmWidth: 0.06,
  hipShoulderSeparation: 6,
  counterRotation: 7,
  frontKneeAtFootContact: 5,
  frontKneeAtRelease: 5,
  trunkSideBendAtRelease: 4,
  releaseHeight: 0.04,
  approachSpeed: 0.4,
  releaseSpeed: 0,
};

/** A change smaller than this is never worth telling anyone about, whatever the spread. */
export const MIN_CHANGE: Record<MetricId, number> = {
  runUpArmWidth: 0.1,
  hipShoulderSeparation: 8,
  counterRotation: 8,
  frontKneeAtFootContact: 8,
  frontKneeAtRelease: 8,
  trunkSideBendAtRelease: 5,
  releaseHeight: 0.06,
  approachSpeed: 0.6,
  releaseSpeed: 3,
};

/** At least this share of a metric's frames must be measured, not filled in. */
export const MIN_WINDOW_SHARE = 0.5;
const GATHER_SECONDS = 0.3;
const MIN_RUN_UP_SECONDS = 0.4;
const FOLLOW_THROUGH_SECONDS = 0.5;

type Series = (number | null)[];

function frameOk(f: PoseFrame | undefined): f is PoseFrame {
  return Array.isArray(f) && f.length >= 33;
}

function qualityWeights(clip: PoseClip): number[] {
  const n = clip.frames.length;
  if (!clip.quality || clip.quality.length !== n) return new Array(n).fill(1);
  return [...clip.quality].map((c) => (c === 'm' ? 1 : c === 'l' ? 0.5 : 0));
}

/** The coverage score if there is one, else the share of frames the model measured. Null when neither exists. */
export function clipCoverage(clip: PoseClip): number | null {
  if (typeof clip.coverage === 'number' && Number.isFinite(clip.coverage)) return clip.coverage;
  if (clip.quality && clip.quality.length === clip.frames.length) {
    return [...clip.quality].filter((c) => c === 'm').length / clip.quality.length;
  }
  return null;
}

export function clipFps(times: number[]): number {
  const span = times[times.length - 1] - times[0];
  return span > 0 ? (times.length - 1) / span : 0;
}

type Series5 = Record<Feature, Series>;

export function featureSeries(frames: PoseFrame[], hand: 'right' | 'left'): { series: Series5; shoulderAz: Series; hipAz: Series; trunkMetres: Series } {
  const side = sideFor(hand);
  const away = hand === 'right' ? -1 : 1;
  const armWidth: Series = [];
  const frontKnee: Series = [];
  const trunkSideBend: Series = [];
  const wristHeight: Series = [];
  const shoulderAzRaw: Series = [];
  const hipAzRaw: Series = [];
  const trunkMetres: Series = [];
  for (const f of frames) {
    if (!frameOk(f)) {
      for (const s of [armWidth, frontKnee, trunkSideBend, wristHeight, shoulderAzRaw, hipAzRaw, trunkMetres]) s.push(null);
      continue;
    }
    const hc = mid(f[LM.lHip], f[LM.rHip]);
    const sc = mid(f[LM.lShoulder], f[LM.rShoulder]);
    const sw = length(sub(f[LM.rShoulder], f[LM.lShoulder]));
    const trunk = sub(sc, hc);
    trunkMetres.push(length(trunk));
    const dl = distanceToLine(f[LM.lWrist], hc, sc);
    const dr = distanceToLine(f[LM.rWrist], hc, sc);
    armWidth.push(dl !== null && dr !== null && sw > 1e-6 ? (dl + dr) / 2 / sw : null);
    frontKnee.push(angleAt(f[side.frontHip], f[side.frontKnee], f[side.frontAnkle]));
    // Side-bend is measured in the hips' own frame: how far the trunk leans toward the player's right, then
    // flipped so that a positive number is a lean away from the bowling arm.
    const rx = f[LM.rHip][0] - f[LM.lHip][0];
    const rz = f[LM.rHip][2] - f[LM.lHip][2];
    const rl = Math.hypot(rx, rz);
    trunkSideBend.push(rl > 1e-6 && trunk[1] > 1e-6 ? away * Math.atan2((trunk[0] * rx + trunk[2] * rz) / rl, trunk[1]) * DEG : null);
    const ground = Math.min(f[LM.lAnkle][1], f[LM.rAnkle][1], f[LM.lHeel][1], f[LM.rHeel][1], f[LM.lToe][1], f[LM.rToe][1]);
    wristHeight.push(f[side.wrist][1] - ground);
    shoulderAzRaw.push(azimuth(f[LM.lShoulder], f[LM.rShoulder]));
    hipAzRaw.push(azimuth(f[LM.lHip], f[LM.rHip]));
  }
  const shoulderAz = unwrapSeries(shoulderAzRaw);
  const hipAz = unwrapSeries(hipAzRaw);
  const shoulderHipSeparation: Series = shoulderAzRaw.map((s, i) => {
    const h = hipAzRaw[i];
    return s === null || h === null ? null : Math.abs(wrap(s - h));
  });
  return { series: { armWidth, frontKnee, trunkSideBend, shoulderHipSeparation, wristHeight }, shoulderAz, hipAz, trunkMetres };
}

type Window = { value: number; share: number; timing: number } | null;

/** Mean of a series over a window of frames, ignoring filled frames. Also how much of the window was measured. */
function windowMean(series: Series, weights: number[], from: number, to: number, mode: 'mean' | 'max' = 'mean'): Window {
  const a = Math.max(0, from);
  const b = Math.min(series.length - 1, to);
  if (b < a) return null;
  const values: number[] = [];
  let weight = 0;
  for (let i = a; i <= b; i++) {
    weight += weights[i];
    const v = series[i];
    if (v !== null && weights[i] > 0) values.push(v);
  }
  const share = weight / (b - a + 1);
  if (values.length === 0) return null;
  const value = mode === 'max' ? Math.max(...values) : mean(values);
  const centre = Math.round((a + b) / 2);
  const before = series[centre - 1];
  const here = series[centre];
  const after = series[centre + 1];
  let timing = 0;
  if (here !== null && here !== undefined) {
    if (before !== null && before !== undefined) timing = Math.max(timing, Math.abs(here - before));
    if (after !== null && after !== undefined) timing = Math.max(timing, Math.abs(after - here));
  }
  // Finding a foot contact is usually out by about a frame (0.6 of a frame, one sigma), and the number moves in that time.
  return { value, share, timing: 0.6 * timing };
}

function noiseFor(id: MetricId, w: { share: number; timing: number }, coverage: number, extra = 0): number {
  const base = Math.hypot(NOISE_FLOOR[id], w.timing, extra);
  return base * (1 + 0.8 * (1 - w.share)) * (1 + 0.5 * (1 - coverage));
}

function phaseMean(series: Series, weights: number[], from: number, to: number): number | null {
  const w = windowMean(series, weights, from, to);
  return w && w.share >= MIN_WINDOW_SHARE ? w.value : null;
}

function approachSpeed(clip: PoseClip, trunkMetres: Series, from: number, to: number): { value: number; extra: number } | null {
  const track = clip.hipTrack;
  if (!track || !track.steadyCamera) return null;
  const n = clip.frames.length;
  if (track.hip.length !== n || track.trunkPx.length !== n) return null;
  const a = Math.max(0, from);
  const b = Math.min(n - 1, to);
  if (b - a < 4) return null;
  const k = Math.min(3, Math.floor((b - a + 1) / 2));
  const avg = (lo: number, hi: number) => {
    let x = 0, y = 0;
    for (let i = lo; i <= hi; i++) { x += track.hip[i].x; y += track.hip[i].y; }
    const c = hi - lo + 1;
    return { x: x / c, y: y / c, t: (clip.times[lo] + clip.times[hi]) / 2 };
  };
  const first = avg(a, a + k - 1);
  const last = avg(b - k + 1, b);
  const dt = last.t - first.t;
  if (dt <= 0.1) return null;
  const metres: number[] = [];
  const pixels: number[] = [];
  for (let i = a; i <= b; i++) {
    const m = trunkMetres[i];
    if (m !== null && track.trunkPx[i] > 1) { metres.push(m); pixels.push(track.trunkPx[i]); }
  }
  if (metres.length < 3) return null;
  const metresPerPx = median(metres) / median(pixels);
  const value = (Math.hypot(last.x - first.x, last.y - first.y) * metresPerPx) / dt;
  // Speed from the screen path assumes the phone is square on and the trunk is upright: allow 5% for that.
  return { value, extra: 0.05 * value };
}

/** Turns a clip's 3D pose frames into per-phase features, the headline metrics and how far to trust each. */
export function summariseClip(clip: PoseClip): SummarisedClip {
  const n = clip.frames.length;
  if (n < 15 || clip.times.length !== n) return { ok: false, reason: 'That clip has too few frames to read an action from.' };
  const fps = clipFps(clip.times);
  if (fps < MIN_FPS) return { ok: false, reason: 'The frame rate is too low to find the release and foot contacts.' };
  const coverage = clipCoverage(clip);
  if (coverage === null) return { ok: false, reason: 'This clip has no pose quality score, so it cannot be used.' };
  if (coverage < MIN_COVERAGE) return { ok: false, reason: 'The camera saw too little of the action in this clip. Film side-on with your whole body in frame.' };

  const events = detectKeyFrames(clip.frames, clip.hand, fps);
  if (!events.ok) return { ok: false, reason: events.reason };
  const { backFootContact: B, frontFootContact: F, release: R } = events.keyFrames;
  const weights = qualityWeights(clip);
  const { series, shoulderAz, trunkMetres } = featureSeries(clip.frames, clip.hand);

  const hw = Math.max(1, Math.round(0.03 * fps));
  const gatherStart = Math.max(0, B - Math.round(GATHER_SECONDS * fps));
  const followEnd = Math.min(n - 1, R + Math.round(FOLLOW_THROUGH_SECONDS * fps));
  const ranges: Record<Phase, [number, number]> = {
    runUp: [0, gatherStart - 1],
    gather: [gatherStart, B - 1],
    backFootContact: [B - hw, B + hw],
    frontFootContact: [F - hw, F + hw],
    release: [R - hw, R + hw],
    followThrough: [Math.min(n - 1, R + hw + 1), followEnd],
  };

  const features = Object.keys(series) as Feature[];
  const phases = {} as Record<Phase, PhaseProfile>;
  for (const phase of PHASES) {
    const [from, to] = ranges[phase];
    const entry: PhaseProfile = { from, to, features: {} };
    for (const feature of features) entry.features[feature] = to >= from ? phaseMean(series[feature], weights, from, to) : null;
    phases[phase] = entry;
  }

  const metrics: Partial<Record<MetricId, MetricValue>> = {};
  const unmeasured: Partial<Record<MetricId, string>> = {};
  const hidden = 'The model could not see this part of the action clearly.';
  const put = (id: MetricId, w: Window, frame: number, extra = 0) => {
    if (!w) { unmeasured[id] = hidden; return; }
    if (w.share < MIN_WINDOW_SHARE) { unmeasured[id] = hidden; return; }
    metrics[id] = { value: w.value, noise: noiseFor(id, w, coverage, extra), share: w.share, frame };
  };

  // Run-up arm width and approach speed need a run-up long enough to read.
  const runUpLength = (gatherStart - 1) / fps;
  if (runUpLength >= MIN_RUN_UP_SECONDS) {
    const w = windowMean(series.armWidth, weights, 0, gatherStart - 1);
    // The widest moment in the run-up is the frame to show.
    let widest = 0;
    for (let i = 0; i < gatherStart; i++) if ((series.armWidth[i] ?? -1) > (series.armWidth[widest] ?? -1)) widest = i;
    put('runUpArmWidth', w && { ...w, timing: 0 }, widest);
    const speed = approachSpeed(clip, trunkMetres, Math.max(0, gatherStart - Math.round(0.5 * fps)), gatherStart - 1);
    if (speed) metrics.approachSpeed = { value: speed.value, noise: Math.hypot(NOISE_FLOOR.approachSpeed, speed.extra) * (1 + 0.5 * (1 - coverage)), share: 1, frame: Math.round(gatherStart / 2) };
    else unmeasured.approachSpeed = clip.hipTrack?.steadyCamera === false ? 'The camera moved, so the run-up speed was not worked out.' : 'There is no hip track for this clip, so the run-up speed was not worked out.';
  } else {
    unmeasured.runUpArmWidth = 'The clip starts too close to the delivery to read the run-up.';
    unmeasured.approachSpeed = 'The clip starts too close to the delivery to read the run-up.';
  }

  // A contact is a single moment, so these read the frame itself rather than an average that would pull in frames from before it.
  put('hipShoulderSeparation', windowMean(series.shoulderHipSeparation, weights, B, B), B);
  put('frontKneeAtFootContact', windowMean(series.frontKnee, weights, F, F), F);
  put('frontKneeAtRelease', windowMean(series.frontKnee, weights, R, R), R);
  put('trunkSideBendAtRelease', windowMean(series.trunkSideBend, weights, R, R), R);
  put('releaseHeight', windowMean(series.wristHeight, weights, R - hw, R + hw, 'max'), R);

  // Counter-rotation: how much further the shoulders wind back after back-foot contact, measured against
  // where they end up at release. The direction of the unwind is read from the clip, so it needs no camera side.
  const sh = shoulderAz;
  const at = (i: number) => sh[Math.max(0, Math.min(n - 1, i))];
  const atF = at(F);
  const atR = at(R);
  if (atF === null || atR === null) unmeasured.counterRotation = hidden;
  else if (Math.abs(atR - atF) < 10) unmeasured.counterRotation = 'The shoulders did not turn clearly between front-foot contact and release.';
  else {
    const dir = Math.sign(atR - atF);
    const wound = (i: number): number | null => {
      const vals = [i - 1, i, i + 1].map((j) => at(j)).filter((v): v is number => v !== null);
      return vals.length ? -dir * (mean(vals) - atR) : null;
    };
    const start = wound(B);
    let peak = start;
    let peakAt = B;
    for (let i = B; i <= F; i++) {
      const v = wound(i);
      if (v !== null && (peak === null || v > peak)) { peak = v; peakAt = i; }
    }
    const share = windowMean(sh, weights, B, F)?.share ?? 0;
    if (start === null || peak === null || share < MIN_WINDOW_SHARE) unmeasured.counterRotation = hidden;
    else metrics.counterRotation = { value: Math.max(0, peak - start), noise: noiseFor('counterRotation', { share, timing: 0 }, coverage), share, frame: peakAt };
  }

  if (clip.speed && clip.speed.confidence !== 'none' && clip.speed.kph > 0) {
    const sigma = Math.max(0.5, (clip.speed.high - clip.speed.low) / (2 * 1.96));
    metrics.releaseSpeed = { value: clip.speed.kph, noise: sigma, share: 1, frame: R };
  } else unmeasured.releaseSpeed = 'There is no release speed estimate for this clip.';

  for (const m of Object.values(metrics)) if (m) m.time = clip.times[Math.max(0, Math.min(n - 1, m.frame))];

  const summary: ClipSummary = {
    version: 1,
    hand: clip.hand,
    fps: Math.round(fps * 10) / 10,
    coverage,
    keyFrames: events.keyFrames,
    keyTimes: { backFootContact: clip.times[B], frontFootContact: clip.times[F], release: clip.times[R] },
    phases,
    metrics,
    unmeasured,
  };
  return { ok: true, summary };
}
