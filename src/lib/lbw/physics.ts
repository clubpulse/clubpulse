import type { Vec3 } from './types';

export const G = 9.81;
export const BALL_RADIUS = 0.036;
export const PITCH_LENGTH = 20.12;
export const STUMP_HALF_WIDTH = 0.1143;
export const STUMP_HEIGHT = 0.711;
/** A ball whose centre is within this of the middle stump, across, would have clipped a stump. */
export const HIT_HALF_WIDTH = STUMP_HALF_WIDTH + BALL_RADIUS;
export const HIT_TOP = STUMP_HEIGHT + BALL_RADIUS;
/** Air drag acceleration is C * speed * velocity. About 0.006 1/m for a cricket ball (12 to 15% of pace lost over a delivery). */
export const DRAG_C = 0.0061;

export function accel(v: Vec3, c: number, swing = 0): Vec3 {
  const s = Math.hypot(v[0], v[1], v[2]);
  return [-c * s * v[0] + swing, -G - c * s * v[1], -c * s * v[2]];
}

export type State = { p: Vec3; v: Vec3 };

export function stepBall(s: State, dt: number, c: number, swing: number): State {
  const f = (st: State) => ({ dp: st.v, dv: accel(st.v, c, swing) });
  const add = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const k1 = f(s);
  const k2 = f({ p: add(s.p, k1.dp, dt / 2), v: add(s.v, k1.dv, dt / 2) });
  const k3 = f({ p: add(s.p, k2.dp, dt / 2), v: add(s.v, k2.dv, dt / 2) });
  const k4 = f({ p: add(s.p, k3.dp, dt), v: add(s.v, k3.dv, dt) });
  const mix = (a: Vec3, b: Vec3, c2: Vec3, d: Vec3): Vec3 => [0, 1, 2].map((i) => (a[i] + 2 * b[i] + 2 * c2[i] + d[i]) / 6 * dt) as Vec3;
  const dp = mix(k1.dp, k2.dp, k3.dp, k4.dp);
  const dv = mix(k1.dv, k2.dv, k3.dv, k4.dv);
  return { p: [s.p[0] + dp[0], s.p[1] + dp[1], s.p[2] + dp[2]], v: [s.v[0] + dv[0], s.v[1] + dv[1], s.v[2] + dv[2]] };
}

/**
 * Fly a ball from a point and velocity until it reaches the plane z = zEnd, or (stopAtGround) comes back down to its own radius.
 * Returns the state and the elapsed time. Stops after 3 seconds in any case.
 */
export function flyTo(p: Vec3, v: Vec3, zEnd: number, c: number, swing = 0, opts: { dt?: number; stopAtGround?: boolean } = {}): { p: Vec3; v: Vec3; t: number; hitGround: boolean } {
  const dt = opts.dt ?? 0.002;
  let s: State = { p, v };
  let t = 0;
  while (t < 3) {
    const next = stepBall(s, dt, c, swing);
    if (opts.stopAtGround && next.p[1] <= BALL_RADIUS && next.v[1] < 0) {
      const f = (s.p[1] - BALL_RADIUS) / Math.max(1e-9, s.p[1] - next.p[1]);
      const lerp = (a: Vec3, b: Vec3): Vec3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      return { p: lerp(s.p, next.p), v: lerp(s.v, next.v), t: t + dt * f, hitGround: true };
    }
    if (next.p[2] >= zEnd) {
      const f = (zEnd - s.p[2]) / Math.max(1e-9, next.p[2] - s.p[2]);
      const lerp = (a: Vec3, b: Vec3): Vec3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      return { p: lerp(s.p, next.p), v: lerp(s.v, next.v), t: t + dt * f, hitGround: false };
    }
    s = next;
    t += dt;
  }
  return { p: s.p, v: s.v, t, hitGround: false };
}

/** Small dense linear algebra, enough for the 2 and 3 parameter fits here. */
export function solveSym(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(m[i][c]) > Math.abs(m[p][c])) p = i;
    if (Math.abs(m[p][c]) < 1e-12) return null;
    [m[c], m[p]] = [m[p], m[c]];
    for (let i = 0; i < n; i++) {
      if (i === c) continue;
      const f = m[i][c] / m[c][c];
      for (let j = c; j <= n; j++) m[i][j] -= f * m[c][j];
    }
  }
  return m.map((row, i) => row[n] / row[i]);
}

export function invert(a: number[][]): number[][] | null {
  const n = a.length;
  const cols: number[][] = [];
  for (let j = 0; j < n; j++) {
    const e = Array(n).fill(0);
    e[j] = 1;
    const x = solveSym(a, e);
    if (!x) return null;
    cols.push(x);
  }
  return Array.from({ length: n }, (_, i) => cols.map((c) => c[i]));
}

/** Weighted linear least squares: rows of the design matrix, observations, one-sigma of each observation. */
export function wls(rows: number[][], y: number[], sigma: number[]): { x: number[]; cov: number[][]; chi2: number } | null {
  const n = rows[0]?.length ?? 0;
  if (rows.length < n || n === 0) return null;
  const N = Array.from({ length: n }, () => Array(n).fill(0));
  const r = Array(n).fill(0);
  rows.forEach((row, k) => {
    const w = 1 / (sigma[k] * sigma[k]);
    for (let i = 0; i < n; i++) {
      r[i] += w * row[i] * y[k];
      for (let j = 0; j < n; j++) N[i][j] += w * row[i] * row[j];
    }
  });
  const cov = invert(N);
  if (!cov) return null;
  const x = cov.map((row) => row.reduce((acc, c, j) => acc + c * r[j], 0));
  let chi2 = 0;
  rows.forEach((row, k) => {
    const res = (y[k] - row.reduce((acc, c, j) => acc + c * x[j], 0)) / sigma[k];
    chi2 += res * res;
  });
  return { x, cov, chi2 };
}

export const normalCdf = (z: number): number => {
  // Abramowitz and Stegun 7.1.26 on erf.
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
};
