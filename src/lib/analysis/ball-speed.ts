// Release speed from a tracked ball, measured against a distance the player marks on the pitch.
//
// Why this exists: the old rule assumed the camera frame was exactly one pitch wide, so the
// reported speed scaled with how far the phone happened to be zoomed. Here the scale comes
// from two points the player taps on a known distance (stump to stump is 20.12 m), speed is a
// straight-line fit over the first stretch of the flight (not the first ten sightings
// wherever they fall) worked back to the moment of release for air drag and gravity, and the
// answer carries an honest range. When the picture does not
// support a number, there is no number.

/**
 * A place the ball was seen, in video pixels, on a numbered frame.
 * `t` is when that frame was shown, in real seconds. With it, time comes from the clip's own
 * timestamps (so variable frame rate and slow-motion are handled); without it, from frame / fps.
 */
export type Sighting = { frame: number; x: number; y: number; t?: number };

/** How far the clip's timing can be trusted, worked out by clip-timing.ts */
export type TimingTrust = {
  /** Real frames a second of the clip, as recorded */
  fps: number | null;
  trusted: boolean;
  /** Share added to the range for timing doubt (0.06 is 6%) */
  extraRelativeError: number;
  /** Plain-English reasons, shown on screen when not trusted */
  reasons: string[];
};
export type PixelPoint = { x: number; y: number };

export type Scale = {
  /** How many metres one pixel covers along the marked line */
  metresPerPixel: number;
  referenceMetres: number;
  referencePixels: number;
  /** Direction of the marked line in the picture, in radians */
  directionRad: number;
  /** Likely error in the scale from tapping by hand, as a share (0.02 is 2%) */
  relativeError: number;
};

export type SpeedConfidence = 'high' | 'medium' | 'low' | 'none';

export type SpeedEstimate = {
  /** Speed at the moment of release, or null when the clip does not support one */
  kph: number | null;
  /** The plain average speed over the measured window, before working back to release */
  meanKph: number | null;
  /** How much was added to the average to get back to release (drag outweighs gravity) */
  releaseCorrectionKph: number;
  /** About 95% range around kph, in the same units */
  low: number | null;
  high: number | null;
  confidence: SpeedConfidence;
  basis: 'calibrated' | 'uncalibrated';
  /** Frames a second of real time the clip was recorded at, when known */
  fps: number | null;
  /** False when the frame rate or frame timing was doubtful and the range was widened for it */
  timingTrusted: boolean;
  /** First frame the ball was seen, which stands in for the release */
  releaseFrame: number | null;
  framesUsed: number;
  windowSeconds: number;
  /** Plain-English reasons, for the screen and for debugging */
  notes: string[];
};

/** Gravity, in metres a second squared. Taken as straight down in the picture (an upright phone). */
const GRAVITY = 9.81;
/**
 * Air drag on a cricket ball, as deceleration = DRAG_PER_METRE * speed squared. From a 7.2 cm,
 * 156 g ball with a drag coefficient of about 0.45. Real values vary with the seam and the
 * air, so the correction carries its own error (CORRECTION_SHARE of itself).
 */
const DRAG_PER_METRE = 0.007;
const CORRECTION_SHARE = 0.4;

/** Slowest and fastest deliveries we will believe from a phone video */
export const SPEED_MIN_KPH = 20;
export const SPEED_MAX_KPH = 175;

const MIN_POINTS = 4;
/** A 240 fps clip has 60 frames in the window; 40 is plenty for a straight-line fit */
const MAX_POINTS = 40;
/** The ball hardly slows in the first quarter-second, so a short window is a fair measure of release speed */
const WINDOW_SECONDS = 0.25;
/** Past this (about a 30% range either way) a speed is not worth showing */
const MAX_RELATIVE_ERROR = 0.15;
/** Each tap is placed by hand; assume it can be about this far out */
const TAP_ERROR_PX = 6;
/** A reference line shorter than this gives a scale too coarse to trust */
const MIN_REFERENCE_PX = 60;
/** Ball centres are only good to about a pixel, so never claim better */
const MIN_NOISE_PX = 1;

/** The scale from two tapped points and the real distance between them, or null if unusable */
export function scaleFromPoints(a: PixelPoint, b: PixelPoint, metres: number): Scale | null {
  if (!(metres > 0)) return null;
  const pixels = Math.hypot(b.x - a.x, b.y - a.y);
  if (!(pixels >= MIN_REFERENCE_PX)) return null;
  return {
    metresPerPixel: metres / pixels,
    referenceMetres: metres,
    referencePixels: pixels,
    directionRad: Math.atan2(b.y - a.y, b.x - a.x),
    relativeError: (TAP_ERROR_PX * Math.SQRT2) / pixels,
  };
}

type Fit = { slope: number; intercept: number; sse: number };

function fitLine(t: number[], v: number[]): Fit {
  const n = t.length;
  const meanT = t.reduce((s, x) => s + x, 0) / n;
  const meanV = v.reduce((s, x) => s + x, 0) / n;
  let stt = 0;
  let stv = 0;
  for (let i = 0; i < n; i++) {
    stt += (t[i] - meanT) ** 2;
    stv += (t[i] - meanT) * (v[i] - meanV);
  }
  const slope = stt > 0 ? stv / stt : 0;
  const intercept = meanV - slope * meanT;
  let sse = 0;
  for (let i = 0; i < n; i++) sse += (v[i] - (intercept + slope * t[i])) ** 2;
  return { slope, intercept, sse };
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const round1 = (value: number) => Math.round(value * 10) / 10;

function none(basis: SpeedEstimate['basis'], notes: string[], extra: Partial<SpeedEstimate> = {}): SpeedEstimate {
  return {
    kph: null,
    meanKph: null,
    releaseCorrectionKph: 0,
    low: null,
    high: null,
    confidence: 'none',
    basis,
    fps: null,
    timingTrusted: true,
    releaseFrame: null,
    framesUsed: 0,
    windowSeconds: 0,
    notes,
    ...extra,
  };
}

/**
 * Release speed from sightings of the ball, in video pixels on numbered frames.
 * Time comes from the frame numbers, so frames where the ball was missed do not matter.
 * Sightings from the bounce onwards are left out, since the ball slows there.
 */
export function estimateReleaseSpeed(
  sightings: Sighting[],
  fps: number,
  scale: Scale | null,
  options: { bounceFrame?: number | null; bounceTime?: number | null; timing?: TimingTrust } = {},
): SpeedEstimate {
  if (!scale) return none('uncalibrated', ['Mark a known distance on the pitch to get a speed.']);
  if (!(fps > 0)) return none('calibrated', ['The frame rate of the clip is unknown.']);

  // When every sighting says when it was shown, use that; otherwise count frames at the given rate
  const stamped = sightings.length > 0 && sightings.every((s) => typeof s.t === 'number' && Number.isFinite(s.t));
  const clock = (s: Sighting) => (stamped ? (s.t as number) : s.frame / fps);
  const seen = new Map<number, Sighting>();
  for (const s of [...sightings].sort((a, b) => clock(a) - clock(b))) if (!seen.has(s.frame)) seen.set(s.frame, s);
  const ordered = [...seen.values()];
  if (ordered.length < MIN_POINTS) {
    return none('calibrated', ['The ball was seen in too few frames to measure a speed.']);
  }

  const releaseFrame = ordered[0].frame;
  const releaseClock = clock(ordered[0]);
  let window = ordered.filter((s) => clock(s) - releaseClock <= WINDOW_SECONDS);
  if (options.bounceTime != null) window = window.filter((s) => clock(s) < (options.bounceTime as number));
  else if (options.bounceFrame != null) window = window.filter((s) => s.frame < (options.bounceFrame as number));
  window = window.slice(0, MAX_POINTS);
  if (window.length < MIN_POINTS) {
    return none('calibrated', ['The ball was seen in too few frames after release to measure a speed.'], { releaseFrame });
  }

  const notes: string[] = [];
  const time = (points: Sighting[]) => points.map((s) => clock(s) - releaseClock);
  let used = window;
  let t = time(used);
  let fx = fitLine(t, used.map((s) => s.x));
  let fy = fitLine(t, used.map((s) => s.y));

  // One pass to drop a sighting that is clearly something else (a glove, a shadow)
  const residuals = used.map((s, i) => Math.hypot(s.x - (fx.intercept + fx.slope * t[i]), s.y - (fy.intercept + fy.slope * t[i])));
  const limit = Math.max(3 * median(residuals), 2.5);
  const kept = used.filter((_, i) => residuals[i] <= limit);
  if (kept.length < used.length && kept.length >= MIN_POINTS) {
    notes.push(`Ignored ${used.length - kept.length} sighting${used.length - kept.length === 1 ? '' : 's'} that did not fit the ball's path.`);
    used = kept;
    t = time(used);
    fx = fitLine(t, used.map((s) => s.x));
    fy = fitLine(t, used.map((s) => s.y));
  }

  const n = used.length;
  const meanT = t.reduce((s, x) => s + x, 0) / n;
  const stt = t.reduce((s, x) => s + (x - meanT) ** 2, 0);
  const pixelsPerSecond = Math.hypot(fx.slope, fy.slope);
  if (!(stt > 0) || !(pixelsPerSecond > 0)) {
    return none('calibrated', ['The ball did not appear to move.'], { releaseFrame, framesUsed: n });
  }

  const sigma = (sse: number) => Math.max(Math.sqrt(sse / Math.max(1, n - 2)), MIN_NOISE_PX);
  const seVx = sigma(fx.sse) / Math.sqrt(stt);
  const seVy = sigma(fy.sse) / Math.sqrt(stt);
  const relSlope = Math.hypot(fx.slope * seVx, fy.slope * seVy) / (pixelsPerSecond * pixelsPerSecond);
  // The line fit gives the velocity half-way through the window. The ball is slowed by the air and
  // pulled down by gravity from the moment it leaves the hand, so work that velocity back to the
  // first sighting: velocity at release = velocity at the middle - acceleration * time elapsed.
  const mpp = scale.metresPerPixel;
  const vx = fx.slope * mpp;
  const vy = fy.slope * mpp;
  const midSpeed = Math.hypot(vx, vy);
  const ax = -DRAG_PER_METRE * midSpeed * vx;
  const ay = GRAVITY - DRAG_PER_METRE * midSpeed * vy;
  const releaseSpeed = Math.hypot(vx - ax * meanT, vy - ay * meanT);
  const meanKph = midSpeed * 3.6;
  const kph = releaseSpeed * 3.6;
  const correctionKph = kph - meanKph;
  // The correction is a model, so part of it is doubt
  const relCorrection = (CORRECTION_SHARE * Math.abs(correctionKph)) / kph;
  const timing = options.timing;
  const timingDoubt = timing && !timing.trusted ? timing.extraRelativeError : 0;
  const relTotal = Math.hypot(relSlope, scale.relativeError, relCorrection, timingDoubt);

  const windowSeconds = t[t.length - 1];
  const common = {
    releaseFrame,
    framesUsed: n,
    windowSeconds: Math.round(windowSeconds * 1000) / 1000,
    fps: timing?.fps ?? null,
    timingTrusted: timing ? timing.trusted : true,
  };

  if (kph < SPEED_MIN_KPH || kph > SPEED_MAX_KPH) {
    return none('calibrated', [...notes, `That works out at ${Math.round(kph)} kph, outside the ${SPEED_MIN_KPH} to ${SPEED_MAX_KPH} kph a phone clip can credibly show. Check the marked distance and that the right object was followed.`], common);
  }
  if (relTotal > MAX_RELATIVE_ERROR) {
    return none('calibrated', [...notes, 'The ball path was too uncertain to give a reliable speed. Try a steadier clip, filmed side-on.'], common);
  }

  // The scale holds along the marked line; a ball travelling across it is measured less truly
  let angle = Math.abs(Math.atan2(fy.slope, fx.slope) - scale.directionRad) % Math.PI;
  angle = (Math.min(angle, Math.PI - angle) * 180) / Math.PI;
  if (angle > 15) notes.push(`The ball travels ${Math.round(angle)}° off the line you marked, so the scale is less exact.`);
  if (n < 6) notes.push(`Only ${n} sightings were used.`);
  if (timing && !timing.trusted) for (const reason of timing.reasons) notes.push(`${reason} The range is wider for it.`);

  let confidence: SpeedConfidence = 'high';
  if (n < 6 || relTotal > 0.05 || angle > 15) confidence = 'medium';
  if (relTotal > 0.08 || angle > 30) confidence = 'low';
  // Doubtful timing never earns top marks
  if (timing && !timing.trusted && confidence === 'high') confidence = 'medium';

  const half = 1.96 * relTotal * kph;
  return {
    kph: round1(kph),
    meanKph: round1(meanKph),
    releaseCorrectionKph: round1(correctionKph),
    low: round1(Math.max(0, kph - half)),
    high: round1(kph + half),
    confidence,
    basis: 'calibrated',
    notes,
    ...common,
  };
}
