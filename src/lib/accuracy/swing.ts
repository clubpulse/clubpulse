import type { Vec3 } from '../action-change/types';
import { bladeRoll } from './batting-defs';

/**
 * A rigid-body model of the bat's swing around the moment it meets the ball, fitted to the handle and toe positions of
 * the frames either side. It turns the bat's position in a handful of frames into a smooth curve, so contact can be
 * timed to a fraction of a frame and every bat measure read at that time from the curve, not from the nearest frame.
 *
 * The model: the handle moves along a quadratic. The bat is a stick of fixed length that turns about the handle. Its
 * direction is an in-plane angle theta and an out-of-plane angle phi, measured in a plane found from the data:
 *   - theta has angular velocity and acceleration, and a different acceleration after contact (the bat is slowed by the
 *     ball, so there is a corner there), so the contact is where the two meet; a cubic term is allowed before contact;
 *   - phi (the swing leaving its plane) is a smooth quadratic through contact.
 * For a given contact time every part of the model is linear, so the fit tries each contact time to a twentieth of a
 * frame and keeps the best. The contact time's own uncertainty is where the fit gets worse by one noise sigma.
 * Where the tracker also saw the ball, the straight-line corner in the ball's path is a second, independent timing and
 * the two are combined by their uncertainties. Where frames are smeared, the two ends of each streak are extra, noisier
 * samples of the bat's direction inside the exposure.
 */

type Matrix = number[][];

function invert(m: Matrix): Matrix | null {
  const n = m.length;
  const a = m.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[piv][c])) piv = r;
    if (Math.abs(a[piv][c]) < 1e-14) return null;
    [a[c], a[piv]] = [a[piv], a[c]];
    const d = a[c][c];
    for (let k = 0; k < 2 * n; k++) a[c][k] /= d;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = a[r][c];
      if (f === 0) continue;
      for (let k = 0; k < 2 * n; k++) a[r][k] -= f * a[c][k];
    }
  }
  return a.map((row) => row.slice(n));
}

/** Weighted least squares: coefficients, (XᵀWX)⁻¹ and the weighted sum of squared residuals. */
function wls(X: Matrix, y: number[], w: number[]): { beta: number[]; inv: Matrix; sse: number } | null {
  const p = X[0].length;
  const N: Matrix = Array.from({ length: p }, () => new Array(p).fill(0));
  const r = new Array(p).fill(0);
  for (let i = 0; i < X.length; i++) {
    for (let a = 0; a < p; a++) {
      r[a] += w[i] * X[i][a] * y[i];
      for (let b = a; b < p; b++) N[a][b] += w[i] * X[i][a] * X[i][b];
    }
  }
  for (let a = 0; a < p; a++) for (let b = 0; b < a; b++) N[a][b] = N[b][a];
  const inv = invert(N);
  if (!inv) return null;
  const beta = inv.map((row) => row.reduce((s, v, k) => s + v * r[k], 0));
  let sse = 0;
  for (let i = 0; i < X.length; i++) {
    const fit = X[i].reduce((s, v, k) => s + v * beta[k], 0);
    sse += w[i] * (y[i] - fit) ** 2;
  }
  return { beta, inv, sse };
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Eigenvector of the smallest eigenvalue of a symmetric 3x3 matrix, by Jacobi rotations. */
function smallestEigenvector(m: Matrix): Vec3 {
  const a = m.map((r) => [...r]);
  const v: Matrix = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 30; sweep++) {
    let off = 0;
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) off += a[i][j] ** 2;
    if (off < 1e-20) break;
    for (let p = 0; p < 2; p++) {
      for (let q = p + 1; q < 3; q++) {
        if (Math.abs(a[p][q]) < 1e-18) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
        const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < 3; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (let k = 0; k < 3; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < 3; k++) { const vkp = v[k][p], vkq = v[k][q]; v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq; }
      }
    }
  }
  let k = 0;
  for (let i = 1; i < 3; i++) if (a[i][i] < a[k][k]) k = i;
  return unit([v[0][k], v[1][k], v[2][k]]);
}

export type SwingInput = {
  dt: number;
  /** Raw tracker positions per frame, in metres (scaled), not smoothed: smoothing would round the corner this fit looks for. */
  handle: Vec3[];
  toe: Vec3[];
  conf: number[];
  /** Bat length, metres, and the share of it from the handle to the point whose speed is reported. */
  length: number;
  sweetShare: number;
  /** The contact as first found, in frames. */
  coarse: number;
  /** The tracker's noise on one coordinate, metres, as a floor for the fit's own residual. */
  noiseFloor: number;
  ball?: (Vec3 | null)[] | null;
  streak?: { handle: [Vec3, Vec3]; toe: [Vec3, Vec3] }[] | null;
  exposure?: number;
};

/** The bat's state at one moment of the fitted swing. */
export type SwingState = { handle: Vec3; handleVel: Vec3; u: Vec3; uDot: Vec3; sweetVel: Vec3 };

export type SwingFit = {
  /** Contact, in frames, and its one-sigma uncertainty in frames. */
  tc: number;
  sigmaTc: number;
  /** The swing's timing without the ball, for comparison. */
  tcSwing: number;
  sigmaSwing: number;
  /** Ball timing and uncertainty, in frames, if the ball was used. */
  tcBall: number | null;
  sigmaBall: number | null;
  /** Spread of the direction residuals, radians, and the number of observations used. */
  rms: number;
  n: number;
  /** True when the best contact time sat on the edge of the range that was searched. */
  atEdge: boolean;
  usedStreak: boolean;
  state: (tauFrames: number) => SwingState;
  /** Propagates the fit's covariance, and the contact time's uncertainty, to any function of the state. */
  sigma: (fn: (s: SwingState) => number | null, wrapDegrees?: boolean) => number;
  /** The direction the bat points and the way it is turning at frame offset `tauFrames` from contact. */
  frames: { i: number; tau: number }[];
  dt: number;
};

type Obs = { t: number; theta: number; phi: number; w: number };

export function fitSwing(inp: SwingInput): SwingFit | null {
  const { dt, handle, toe, conf, length: L } = inp;
  const n = handle.length;
  const fps = 1 / dt;
  const half = clamp(Math.round(0.065 * fps), 4, 30);
  const range = clamp(0.02 * fps, 1.5, 6);
  // The ball first, if it was seen: where its straight path turns tells where the bat met it, whatever the bat did.
  const ball = inp.ball ? fitBall(inp.ball, dt) : null;
  const c0 = Math.round(ball ? ball.tc : inp.coarse);
  const lo = Math.max(0, c0 - half - Math.ceil(range)), hi = Math.min(n - 1, c0 + half + Math.ceil(range));
  const idx: number[] = [];
  for (let i = lo; i <= hi; i++) if (conf[i] >= 0.3) idx.push(i);
  if (idx.length < 9) return null;

  // 1. The handle: a quadratic in time through the window, per axis.
  const tHandle = idx.map((i) => (i - c0) * dt);
  const wC = idx.map((i) => clamp(conf[i], 0.2, 1) ** 2);
  const handleFit = [0, 1, 2].map((a) => wls(tHandle.map((t) => [1, t, 0.5 * t * t]), idx.map((i) => handle[i][a]), wC));
  if (handleFit.some((f) => !f)) return null;
  const hAt = (t: number): Vec3 => handleFit.map((f) => f!.beta[0] + f!.beta[1] * t + 0.5 * f!.beta[2] * t * t) as Vec3;

  // 2. Directions of the bat, from the toe against the fitted handle.
  const g = idx.map((i) => unit([toe[i][0] - hAt((i - c0) * dt)[0], toe[i][1] - hAt((i - c0) * dt)[1], toe[i][2] - hAt((i - c0) * dt)[2]]));
  const mean: Vec3 = [0, 0, 0];
  for (const v of g) { mean[0] += v[0] / g.length; mean[1] += v[1] / g.length; mean[2] += v[2] / g.length; }
  const cov: Matrix = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const v of g) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) cov[a][b] += ((v[a] - mean[a]) * (v[b] - mean[b])) / g.length;
  let nrm = smallestEigenvector(cov);
  const nearest = g[idx.reduce((best, i, k) => (Math.abs(i - c0) < Math.abs(idx[best] - c0) ? k : best), 0)];
  const e1 = unit([nearest[0] - nrm[0] * dot(nearest, nrm), nearest[1] - nrm[1] * dot(nearest, nrm), nearest[2] - nrm[2] * dot(nearest, nrm)]);
  const e2 = cross(nrm, e1);
  nrm = unit(nrm);
  const angles = (v: Vec3) => ({ theta: Math.atan2(dot(v, e2), dot(v, e1)), phi: Math.asin(clamp(dot(v, nrm), -1, 1)) });

  const obs: Obs[] = idx.map((i, k) => ({ t: (i - c0) * dt, ...angles(g[k]), w: wC[k] }));
  // Smeared frames: the two ends of each streak, a noisier sample of the direction inside the exposure.
  let usedStreak = false;
  if (inp.streak && inp.exposure && inp.exposure >= 0.0005) {
    const e = inp.exposure;
    for (const i of idx) {
      const s = inp.streak[i];
      if (!s) continue;
      for (const [end, off] of [[s.toe[0], -e / 2], [s.toe[1], e / 2]] as [Vec3, number][]) {
        const t = (i - c0) * dt + off;
        const h = hAt(t);
        const a = angles(unit([end[0] - h[0], end[1] - h[1], end[2] - h[2]]));
        obs.push({ t, theta: a.theta, phi: a.phi, w: 0.25 * clamp(conf[i], 0.2, 1) ** 2 });
      }
    }
    usedStreak = true;
  }

  // 4. Try every contact time; keep the one the bat's turning (and the ball) agree on best.
  const cubic = false;
  const designTheta = (t: number): number[] => (t < 0 ? [1, t, 0.5 * t * t, cubic ? (t * t * t) / 6 : 0, 0, 0] : [1, 0, 0, 0, t, 0.5 * t * t]);
  const trim = (rows: number[][]) => (cubic ? rows : rows.map((r) => r.filter((_, k) => k !== 3)));
  const fitTheta = (tc: number) => {
    const pre = obs.filter((o) => o.t - tc * dt < 0), post = obs.filter((o) => o.t - tc * dt >= 0);
    if (pre.length < (cubic ? 6 : 4) || post.length < 3) return null;
    const rows = trim(obs.map((o) => designTheta(o.t - tc * dt)));
    // The post-contact columns need at least 3 points; guard against all-zero columns.
    return wls(rows, obs.map((o) => o.theta), obs.map((o) => o.w));
  };
  const step = 0.05;
  const grid: { tc: number; sse: number }[] = [];
  for (let tc = -range; tc <= range + 1e-9; tc += step) {
    const f = fitTheta(tc);
    if (f) grid.push({ tc, sse: f.sse });
  }
  if (grid.length < 10) return null;
  const pTheta = cubic ? 6 : 5;
  const dofTheta = Math.max(1, obs.length - pTheta);
  const floorTheta = (0.5 * inp.noiseFloor) / L;
  let best = grid[0];
  for (const gp of grid) if (gp.sse < best.sse) best = gp;
  const sigma2 = Math.max(best.sse / dofTheta, floorTheta * floorTheta);
  // Chi-square along the contact time, adding the ball's timing as a second measurement.
  const ballRel = ball ? ball.tc - c0 : 0;
  const chi = (gp: { tc: number; sse: number }, withBall: boolean) => gp.sse / sigma2 + (withBall && ball ? ((gp.tc - ballRel) / ball.sigma) ** 2 : 0);
  const crossing = (withBall: boolean) => {
    let k = 0;
    for (let i = 1; i < grid.length; i++) if (chi(grid[i], withBall) < chi(grid[k], withBall)) k = i;
    const c0v = chi(grid[k], withBall);
    let left = grid[0].tc, right = grid[grid.length - 1].tc;
    for (let i = k; i >= 0; i--) if (chi(grid[i], withBall) > c0v + 1) { const a = chi(grid[i], withBall), b = chi(grid[i + 1] ?? grid[i], withBall); left = grid[i].tc + ((a - (c0v + 1)) / Math.max(1e-12, a - b)) * step; break; }
    for (let i = k; i < grid.length; i++) if (chi(grid[i], withBall) > c0v + 1) { const a = chi(grid[i - 1] ?? grid[i], withBall), b = chi(grid[i], withBall); right = grid[i - 1 >= 0 ? i - 1 : i].tc + ((c0v + 1 - a) / Math.max(1e-12, b - a)) * step; break; }
    // A parabola through the lowest three points refines the minimum between grid points.
    let tcBest = grid[k].tc;
    if (k > 0 && k < grid.length - 1) {
      const y0 = chi(grid[k - 1], withBall), y1 = c0v, y2 = chi(grid[k + 1], withBall);
      const den = y0 - 2 * y1 + y2;
      if (den > 1e-12) tcBest += clamp((0.5 * (y0 - y2)) / den, -1, 1) * step;
    }
    return { tc: tcBest, sigma: Math.max(0.03, (right - left) / 2), atEdge: k <= 1 || k >= grid.length - 2 };
  };
  const swingOnly = crossing(false);
  const combined = ball ? crossing(true) : swingOnly;
  const tc = combined.tc;

  // 5. Refit everything at the chosen contact time, so each parameter is read at contact.
  const final = fitTheta(tc);
  if (!final) return null;
  const rowsFinal = obs.map((o) => [1, o.t - tc * dt, 0.5 * (o.t - tc * dt) ** 2]);
  const phiFit = wls(rowsFinal, obs.map((o) => o.phi), obs.map((o) => o.w));
  if (!phiFit) return null;
  const tHand = idx.map((i) => (i - c0) * dt - tc * dt);
  const handleFinal = [0, 1, 2].map((a) => wls(tHand.map((t) => [1, t, 0.5 * t * t]), idx.map((i) => handle[i][a]), wC));
  if (handleFinal.some((f) => !f)) return null;

  const dofPhi = Math.max(1, obs.length - 3);
  const sigTheta = Math.sqrt(Math.max(final.sse / dofTheta, floorTheta * floorTheta));
  const sigPhi = Math.sqrt(Math.max(phiFit.sse / dofPhi, floorTheta * floorTheta));
  const sigHandle = [0, 1, 2].map((a) => Math.sqrt(Math.max(handleFinal[a]!.sse / Math.max(1, idx.length - 3), (0.5 * inp.noiseFloor) ** 2)));
  const b = final.beta;
  const theta = { th0: b[0], wm: b[1], am: b[2], jm: cubic ? b[3] : 0, wp: cubic ? b[4] : b[3], ap: cubic ? b[5] : b[4] };
  const phi = { p0: phiFit.beta[0], p1: phiFit.beta[1], p2: phiFit.beta[2] };

  // The parameters that carry the contact reading, and their covariance.
  type P = number[]; // [th0, w, phi0, phi1, h0x, h0y, h0z, h1x, h1y, h1z]
  const P0: P = [theta.th0, theta.wm, phi.p0, phi.p1, ...[0, 1, 2].map((a) => handleFinal[a]!.beta[0]), ...[0, 1, 2].map((a) => handleFinal[a]!.beta[1])];
  const C: Matrix = Array.from({ length: 10 }, () => new Array(10).fill(0));
  const iT = final.inv; // indices 0 (th0) and 1 (wm)
  C[0][0] = iT[0][0] * sigTheta ** 2; C[0][1] = C[1][0] = iT[0][1] * sigTheta ** 2; C[1][1] = iT[1][1] * sigTheta ** 2;
  C[2][2] = phiFit.inv[0][0] * sigPhi ** 2; C[2][3] = C[3][2] = phiFit.inv[0][1] * sigPhi ** 2; C[3][3] = phiFit.inv[1][1] * sigPhi ** 2;
  for (let a = 0; a < 3; a++) {
    const iH = handleFinal[a]!.inv;
    C[4 + a][4 + a] = iH[0][0] * sigHandle[a] ** 2; C[4 + a][7 + a] = C[7 + a][4 + a] = iH[0][1] * sigHandle[a] ** 2; C[7 + a][7 + a] = iH[1][1] * sigHandle[a] ** 2;
  }

  const stateOf = (P: P, tauFrames: number): SwingState => {
    const t = tauFrames * dt;
    const post = t > 0;
    const th = post ? P[0] + (post ? theta.wp : P[1]) * t + 0.5 * theta.ap * t * t : P[0] + P[1] * t + 0.5 * theta.am * t * t + (theta.jm * t * t * t) / 6;
    const thd = post ? theta.wp + theta.ap * t : P[1] + theta.am * t + 0.5 * theta.jm * t * t;
    const ph = P[2] + P[3] * t + 0.5 * phi.p2 * t * t;
    const phd = P[3] + phi.p2 * t;
    const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
    const inplane: Vec3 = [ct * e1[0] + st * e2[0], ct * e1[1] + st * e2[1], ct * e1[2] + st * e2[2]];
    const dInplane: Vec3 = [-st * e1[0] + ct * e2[0], -st * e1[1] + ct * e2[1], -st * e1[2] + ct * e2[2]];
    const u: Vec3 = [cp * inplane[0] + sp * nrm[0], cp * inplane[1] + sp * nrm[1], cp * inplane[2] + sp * nrm[2]];
    const uDot: Vec3 = [0, 1, 2].map((a) => cp * dInplane[a] * thd + (-sp * inplane[a] + cp * nrm[a]) * phd) as Vec3;
    const hp: Vec3 = [0, 1, 2].map((a) => P[4 + a] + P[7 + a] * t + 0.5 * handleFinal[a]!.beta[2] * t * t) as Vec3;
    const hv: Vec3 = [0, 1, 2].map((a) => P[7 + a] + handleFinal[a]!.beta[2] * t) as Vec3;
    const sweetVel: Vec3 = [hv[0] + inp.sweetShare * L * uDot[0], hv[1] + inp.sweetShare * L * uDot[1], hv[2] + inp.sweetShare * L * uDot[2]];
    return { handle: hp, handleVel: hv, u, uDot, sweetVel };
  };

  const sigma = (fn: (s: SwingState) => number | null, wrapDegrees = false): number => {
    const read = (P: P, tau: number) => fn(stateOf(P, tau));
    const base = read(P0, 0);
    if (base === null) return Infinity;
    const diff = (a: number, b: number) => (wrapDegrees ? ((a - b + 540) % 360) - 180 : a - b);
    const grad: number[] = [];
    for (let k = 0; k < 10; k++) {
      const h = k < 4 ? 1e-4 : 1e-4;
      const Pp = [...P0]; Pp[k] += h;
      const v = read(Pp, 0);
      grad.push(v === null ? 0 : diff(v, base) / h);
    }
    let varP = 0;
    for (let a = 0; a < 10; a++) for (let c = 0; c < 10; c++) varP += grad[a] * C[a][c] * grad[c];
    // Reading a fraction of a frame early or late moves the value: the contact time's uncertainty carries through.
    const early = read(P0, -0.25);
    const rate = early === null ? 0 : diff(base, early) / 0.25;
    return Math.sqrt(Math.max(0, varP) + (rate * combined.sigma) ** 2);
  };

  return {
    tc: c0 + tc,
    sigmaTc: combined.sigma,
    tcSwing: c0 + swingOnly.tc,
    sigmaSwing: swingOnly.sigma,
    tcBall: ball ? ball.tc : null,
    sigmaBall: ball ? ball.sigma : null,
    rms: Math.sqrt(final.sse / obs.length),
    n: obs.length,
    atEdge: combined.atEdge,
    usedStreak,
    state: (tau) => stateOf(P0, tau),
    sigma,
    frames: idx.map((i) => ({ i, tau: i - (c0 + tc) })),
    dt,
  };
}

/**
 * When the ball's path turns, in frames, and how sure that is. Each axis is a straight line before and a straight line after,
 * meeting at one time; the time is where the lines fit best, and its uncertainty is where they fit worse by one sigma.
 * Refused unless the path really does turn: a ball the bat did not meet keeps a straight path.
 */
function fitBall(track: (Vec3 | null)[], dt: number): { tc: number; sigma: number } | null {
  const pts: { t: number; p: Vec3 }[] = [];
  track.forEach((b, i) => { if (b) pts.push({ t: i * dt, p: b }); });
  if (pts.length < 8) return null;
  const tLo = pts[3].t, tHi = pts[pts.length - 4].t;
  const lines = (tc: number, sig: number[]) => {
    const pre = pts.filter((q) => q.t < tc).length;
    if (pre < 3 || pts.length - pre < 3) return null;
    let sse = 0;
    const slopes: [number, number][] = [];
    for (let a = 0; a < 3; a++) {
      const f = wls(pts.map((q) => [1, Math.min(0, q.t - tc), Math.max(0, q.t - tc)]), pts.map((q) => q.p[a]), pts.map(() => 1 / (sig[a] * sig[a])));
      if (!f) return null;
      sse += f.sse;
      slopes.push([f.beta[1], f.beta[2]]);
    }
    return { sse, slopes };
  };
  // A coarse look at half-frame steps with equal weights, then the noise on each axis from the best of them.
  let bestT = tLo, bestS = Infinity;
  for (let t = tLo; t <= tHi; t += 0.5 * dt) { const l = lines(t, [1, 1, 1]); if (l && l.sse < bestS) { bestS = l.sse; bestT = t; } }
  if (!Number.isFinite(bestS)) return null;
  const sig = [0, 1, 2].map((a) => {
    const f = wls(pts.map((q) => [1, Math.min(0, q.t - bestT), Math.max(0, q.t - bestT)]), pts.map((q) => q.p[a]), pts.map(() => 1));
    return f ? Math.max(0.004, Math.sqrt(f.sse / Math.max(1, pts.length - 3))) : 1;
  });
  const grid: { t: number; chi: number }[] = [];
  for (let t = Math.max(tLo, bestT - 2.5 * dt); t <= Math.min(tHi, bestT + 2.5 * dt) + 1e-12; t += 0.05 * dt) { const l = lines(t, sig); if (l) grid.push({ t, chi: l.sse }); }
  if (grid.length < 10) return null;
  let k = 0;
  for (let i = 1; i < grid.length; i++) if (grid[i].chi < grid[k].chi) k = i;
  const min = grid[k].chi;
  let left = grid[0].t, right = grid[grid.length - 1].t;
  for (let i = k; i >= 0; i--) if (grid[i].chi > min + 1) { left = grid[i].t; break; }
  for (let i = k; i < grid.length; i++) if (grid[i].chi > min + 1) { right = grid[i].t; break; }
  const best = lines(grid[k].t, sig);
  if (!best) return null;
  // The ball must have been turned: its velocity before and after differ by more than a few metres per second.
  const dv = Math.hypot(...best.slopes.map(([a, b]) => b - a));
  if (dv < 4) return null;
  return { tc: grid[k].t / dt, sigma: Math.max(0.05, (right - left) / (2 * dt)) };
}

/** What the blade edges give: the turn of the blade about the bat, read at contact. */
export type RollFit = { valueDegrees: number; sigmaDegrees: number; n: number; visible: number };

/**
 * The face of the blade at contact. Each frame where both edges are seen gives the blade's turn about the bat; a quadratic
 * through those, read at the fitted contact time, gives the value.
 */
export function fitRoll(
  fit: SwingFit,
  blade: { a: Vec3[]; b: Vec3[]; conf: number[] },
  minConf: number,
  noiseFloor: number,
): RollFit | null {
  const pts: { t: number; r: number; w: number }[] = [];
  let vis = 0, seen = 0;
  for (const f of fit.frames) {
    if (Math.abs(f.tau) > 0.07 / fit.dt) continue;
    seen++;
    const c = blade.conf[f.i];
    if (c < minConf) continue;
    vis++;
    const st = fit.state(f.tau);
    const w: Vec3 = [blade.b[f.i][0] - blade.a[f.i][0], blade.b[f.i][1] - blade.a[f.i][1], blade.b[f.i][2] - blade.a[f.i][2]];
    const r = bladeRoll(st.u, st.uDot, w);
    if (r === null) continue;
    pts.push({ t: f.tau * fit.dt, r, w: clamp(c, 0.2, 1) ** 2 });
  }
  if (pts.length < 6) return null;
  const q = wls(pts.map((p) => [1, p.t, 0.5 * p.t * p.t]), pts.map((p) => p.r), pts.map((p) => p.w));
  if (!q) return null;
  const floor = ((0.5 * noiseFloor * Math.SQRT2) / 0.108) * (180 / Math.PI);
  const sig = Math.sqrt(Math.max(q.sse / Math.max(1, pts.length - 3), floor * floor));
  const varVal = q.inv[0][0] * sig * sig;
  const rate = q.beta[1] * fit.dt; // degrees per frame
  return { valueDegrees: q.beta[0], sigmaDegrees: Math.sqrt(varVal + (rate * fit.sigmaTc) ** 2), n: pts.length, visible: seen ? vis / seen : 0 };
}
