// Pure. Fits the physics of a ball (gravity and drag) through all of the detections at once, rather than taking speed
// from one frame to the next. The delivery is two arcs, before and after the bounce; the bounce is where they meet, to a
// fraction of a frame. A motion-blur streak, when the detector gives one, is a direct reading of velocity inside a frame
// and joins the fit as an extra, noisier observation.
//
// The result is the same at any frame rate; more frames and streaks simply make it tighter, which the confidence reports.

import { MIN_FPS } from './constants';
import { stepAir, type V3 } from './physics';

export type Detection = {
  /** Seconds */
  t: number;
  p: V3;
  /** Velocity read from the blur streak in this frame, when there is one (m/s, ground frame) */
  streak?: V3;
};
export type FitNoise = { /** Position noise, 1 sigma, metres */ pos: number; /** Streak velocity noise, 1 sigma, m/s */ streak: number };
export const DEFAULT_NOISE: FitNoise = { pos: 0.08, streak: 2.5 };

export type Arc = {
  /** State at `t0` */
  t0: number; p0: V3; v0: V3;
  /** Root mean square of the position residuals, metres */
  rms: number;
  /** Standard deviation of the fitted velocity components (m/s), from the fit's covariance */
  vSigma: V3;
};

const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);

function solve(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
    if (Math.abs(M[piv][c]) < 1e-12) return null;
    [M[c], M[piv]] = [M[piv], M[c]];
    for (let r = c + 1; r < n; r++) {
      const k = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) x[r] = (M[r][n] - dot(M[r].slice(r + 1, n), x.slice(r + 1))) / M[r][r];
  return x;
}

/** State at each observation time, stepping from the start state (backwards in time too, for arcs that are extended back to the bounce). */
function propagate(p0: V3, v0: V3, t0: number, times: number[]): Array<{ p: V3; v: V3 }> {
  return times.map((t) => {
    let p = p0, v = v0;
    const span = t - t0;
    const n = Math.max(1, Math.ceil(Math.abs(span) / 0.002));
    const dt = span / n;
    for (let i = 0; i < n; i++) { const s = stepAir(p, v, dt); p = s.p; v = s.v; }
    return { p, v };
  });
}

export function fitArc(dets: Detection[], noise: FitNoise = DEFAULT_NOISE): Arc | null {
  if (dets.length < 4) return null;
  const t0 = dets[0].t;
  const times = dets.map((d) => d.t);
  // Start from a straight line through the first few points, with gravity put back
  const k = Math.min(3, dets.length - 1);
  const dt = dets[k].t - t0;
  let theta = [
    dets[0].p.x, dets[0].p.y, dets[0].p.z,
    (dets[k].p.x - dets[0].p.x) / dt, (dets[k].p.y - dets[0].p.y) / dt, (dets[k].p.z - dets[0].p.z) / dt + 4.905 * dt,
  ];

  const residuals = (th: number[]) => {
    const states = propagate({ x: th[0], y: th[1], z: th[2] }, { x: th[3], y: th[4], z: th[5] }, t0, times);
    const r: number[] = [];
    states.forEach((s, i) => {
      r.push((s.p.x - dets[i].p.x) / noise.pos, (s.p.y - dets[i].p.y) / noise.pos, (s.p.z - dets[i].p.z) / noise.pos);
      const st = dets[i].streak;
      if (st) r.push((s.v.x - st.x) / noise.streak, (s.v.y - st.y) / noise.streak, (s.v.z - st.z) / noise.streak);
    });
    return r;
  };

  const cost = (r: number[]) => dot(r, r);
  let r = residuals(theta), c = cost(r), lambda = 1e-3;
  let JtJ: number[][] = [];
  for (let iter = 0; iter < 25; iter++) {
    const steps = [1e-4, 1e-4, 1e-4, 1e-3, 1e-3, 1e-3];
    const J: number[][] = theta.map((_, j) => {
      const up = theta.slice(); up[j] += steps[j];
      return residuals(up).map((v, i) => (v - r[i]) / steps[j]);
    });
    JtJ = J.map((a) => J.map((b) => dot(a, b)));
    const g = J.map((a) => dot(a, r));
    let improved = false;
    for (let tries = 0; tries < 6; tries++) {
      const damped = JtJ.map((row, i) => row.map((v, j) => (i === j ? v * (1 + lambda) + 1e-9 : v)));
      const d = solve(damped, g.map((v) => -v));
      if (!d) { lambda *= 10; continue; }
      const cand = theta.map((v, i) => v + d[i]);
      const rc = residuals(cand), cc = cost(rc);
      if (cc < c) { theta = cand; r = rc; improved = cc < c - 1e-9; c = cc; lambda = Math.max(1e-6, lambda / 3); break; }
      lambda *= 10;
    }
    if (!improved) break;
  }

  // Covariance of the velocity: the inverse of JtJ, one column at a time
  const vSigma = [0, 0, 0];
  for (let j = 3; j < 6; j++) {
    const e = new Array<number>(6).fill(0); e[j] = 1;
    const col = solve(JtJ.map((row) => row.slice()), e);
    vSigma[j - 3] = col ? Math.sqrt(Math.max(0, col[j])) : Number.POSITIVE_INFINITY;
  }
  const states = propagate({ x: theta[0], y: theta[1], z: theta[2] }, { x: theta[3], y: theta[4], z: theta[5] }, t0, times);
  const sq = states.reduce((s, st, i) => s + (st.p.x - dets[i].p.x) ** 2 + (st.p.y - dets[i].p.y) ** 2 + (st.p.z - dets[i].p.z) ** 2, 0);
  return {
    t0, p0: { x: theta[0], y: theta[1], z: theta[2] }, v0: { x: theta[3], y: theta[4], z: theta[5] },
    rms: Math.sqrt(sq / dets.length), vSigma: { x: vSigma[0], y: vSigma[1], z: vSigma[2] },
  };
}

/** Where an arc is at time t. */
export const arcAt = (arc: Arc, t: number): { p: V3; v: V3 } => propagate(arc.p0, arc.v0, arc.t0, [t])[0];

/** The time, searching forwards or back from the arc's start, when its height reaches the ground. */
function groundTime(arc: Arc, direction: 1 | -1): number | null {
  let t = arc.t0, prev = arc.p0.z;
  for (let i = 0; i < 400; i++) {
    t += direction * 0.002;
    const z = arcAt(arc, t).p.z;
    if ((prev > 0 && z <= 0) || (prev < 0 && z >= 0)) {
      // Sub-step: linear between the two samples
      const frac = prev / (prev - z);
      return t - direction * 0.002 + direction * 0.002 * frac;
    }
    prev = z;
  }
  return null;
}

export type DeliveryFit = {
  /** Speed at the first detection, m/s */
  pace: number;
  paceSigma: number;
  bounce: { x: number; y: number; t: number } | null;
  /** Where the path crosses the plane y = planeY, off the second arc */
  atPlane: { x: number; z: number } | null;
  rms: number;
  /** 0 to 1 */
  confidence: number;
};

const speedOf = (v: V3) => Math.hypot(v.x, v.y, v.z);

/** The whole delivery: two arcs split at the bounce, joined at the ground. */
export function fitDelivery(dets: Detection[], planeY: number, noise: FitNoise = DEFAULT_NOISE): DeliveryFit | null {
  if (dets.length < 8) return null;
  // Where the bounce falls is not known: try every split among the frames near the ground and keep the one that fits both arcs best
  const near = dets.map((d, i) => ({ z: d.p.z, i })).filter((d) => d.z < 0.35 + 2 * noise.pos).map((d) => d.i);
  let best: { cost: number; pre: Arc; post: Arc | null; k: number } | null = null;
  const lo = near.length ? Math.min(...near) : Math.floor(dets.length / 2), hi = near.length ? Math.max(...near) + 1 : lo + 1;
  const stride = Math.max(1, Math.floor((hi - lo) / 8));
  for (let k = Math.max(4, lo); k <= Math.min(dets.length, hi); k += stride) {
    const pre = fitArc(dets.slice(0, k), noise);
    if (!pre) continue;
    const postDets = dets.slice(k);
    const post = postDets.length >= 4 ? fitArc(postDets, noise) : null;
    const cost = (pre.rms * pre.rms) * k + (post ? post.rms * post.rms * postDets.length : 0);
    if (!best || cost < best.cost) best = { cost, pre, post, k };
  }
  if (!best) return null;
  const { pre, post } = best;
  // The bounce: where each arc meets the ground; take the middle of the two when the second arc was fitted
  const a = groundTime(pre, 1);
  const b = post ? groundTime(post, -1) : null;
  const times = [a, b].filter((v): v is number => v != null);
  let bounce: DeliveryFit['bounce'] = null;
  if (times.length) {
    const t = times.reduce((s, v) => s + v, 0) / times.length;
    const pa = a != null ? arcAt(pre, a).p : null, pb = b != null && post ? arcAt(post, b).p : null;
    const ps = [pa, pb].filter((v): v is V3 => v != null);
    bounce = { t, x: ps.reduce((s, v) => s + v.x, 0) / ps.length, y: ps.reduce((s, v) => s + v.y, 0) / ps.length };
  }
  // Where it crosses the stump plane: run the second arc forwards until it gets there
  let atPlane: DeliveryFit['atPlane'] = null;
  const track = post ?? pre;
  for (let t = track.t0; t < track.t0 + 1.2; t += 0.004) {
    const s = arcAt(track, t).p;
    if (s.y <= planeY) { atPlane = { x: s.x, z: s.z }; break; }
  }
  const sigmaPace = (pre.vSigma.x + pre.vSigma.y + pre.vSigma.z) / 3;
  const rmsRatio = Math.min(2, pre.rms / noise.pos);
  const confidence = Math.max(0, Math.min(1, 1 - 0.5 * rmsRatio) * (1 - Math.min(0.6, sigmaPace / 6)));
  return { pace: speedOf(pre.v0), paceSigma: sigmaPace, bounce, atPlane, rms: pre.rms, confidence };
}

export type ShotExitFit = { speed: number; dirDeg: number; launchDeg: number; dirSigmaDeg: number; confidence: number };

/**
 * Exit speed, direction and launch angle from the first ball detections after contact. The bat's swing direction from pose,
 * when given, is blended in by how well each is known: the fewer ball frames, the more the bat counts.
 */
export function fitShotExit(dets: Detection[], opts: { batDirDeg?: number; batSigmaDeg?: number; noise?: FitNoise } = {}): ShotExitFit | null {
  const arc = fitArc(dets, opts.noise ?? DEFAULT_NOISE);
  if (!arc) return null;
  const v = arc.v0;
  const horiz = Math.hypot(v.x, v.y);
  const dirFit = (Math.atan2(v.x, v.y) * 180) / Math.PI;
  const launch = (Math.atan2(v.z, horiz) * 180) / Math.PI;
  const sigmaFit = horiz > 0 ? ((Math.hypot(arc.vSigma.x, arc.vSigma.y) / horiz) * 180) / Math.PI : 90;
  let dir = dirFit, sigma = sigmaFit;
  if (opts.batDirDeg != null) {
    const sb = opts.batSigmaDeg ?? 12;
    const wFit = 1 / (sigmaFit * sigmaFit), wBat = 1 / (sb * sb);
    dir = (dirFit * wFit + opts.batDirDeg * wBat) / (wFit + wBat);
    sigma = Math.sqrt(1 / (wFit + wBat));
  }
  return { speed: speedOf(v), dirDeg: dir, launchDeg: launch, dirSigmaDeg: sigma, confidence: Math.max(0, Math.min(1, 1 - sigma / 25)) };
}

// ── Capture rate ──────────────────────────────────────────────────────────────────────────────────────────────────
/** The real frame rate of a clip from its frame times: the median gap, so a dropped frame does not move it. */
export function detectCaptureFps(times: number[]): number | null {
  if (times.length < 4) return null;
  const gaps = times.slice(1).map((t, i) => t - times[i]).filter((g) => g > 0).sort((a, b) => a - b);
  if (gaps.length < 3) return null;
  return 1 / gaps[Math.floor(gaps.length / 2)];
}

export type CaptureAdvice = { fps: number | null; usable: boolean; tier: 'slow' | 'baseline' | 'high' | 'very-high' | 'unknown'; message: string | null };
export function captureAdvice(fps: number | null): CaptureAdvice {
  if (fps == null) return { fps, usable: false, tier: 'unknown', message: 'We could not tell the frame rate of this clip.' };
  if (fps < MIN_FPS - 5) return { fps, usable: false, tier: 'slow', message: `This clip is ${Math.round(fps)} frames a second. Switch the camera to 60 fps or more (Settings, Camera, Record Video) and film the ball again.` };
  if (fps < 100) return { fps, usable: true, tier: 'baseline', message: null };
  if (fps < 200) return { fps, usable: true, tier: 'high', message: null };
  return { fps, usable: true, tier: 'very-high', message: null };
}
