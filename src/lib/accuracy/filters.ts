/** Smoothing that keeps fast moves. Offline smoothing for pose coordinates, one series at a time. */

/** One-euro filter: smooths slow movement hard and fast movement lightly. For live use; the clip pipeline uses `rtsSmooth`. */
export function oneEuro(values: number[], dt: number, minCutoff = 1.5, beta = 4, dCutoff = 1): number[] {
  const alpha = (cutoff: number) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  const out: number[] = [];
  let prev = values[0];
  let dPrev = 0;
  for (let i = 0; i < values.length; i++) {
    if (i === 0) { out.push(values[0]); continue; }
    const rate = (values[i] - prev) / dt;
    const dHat = dPrev + alpha(dCutoff) * (rate - dPrev);
    const cutoff = minCutoff + beta * Math.abs(dHat);
    const x = prev + alpha(cutoff) * (values[i] - prev);
    out.push(x);
    prev = x;
    dPrev = dHat;
  }
  return out;
}

/**
 * Kalman filter and Rauch-Tung-Striebel smoother on a constant-velocity model.
 * The process noise grows with the speed, so a fast move (the arm at release) is followed, not flattened.
 *
 * @param sigma measurement noise, one sigma, in the series' own unit
 * @param q     white-noise acceleration intensity at rest
 * @param gain  how much the process noise grows per (unit/s)^2 of speed
 */
export function rtsSmooth(values: number[], dt: number, sigma: number, q = 60, gain = 0.5): number[] {
  const n = values.length;
  if (n < 3) return [...values];
  const speed = values.map((_, i) => Math.abs(values[Math.min(n - 1, i + 1)] - values[Math.max(0, i - 1)]) / (dt * (Math.min(n - 1, i + 1) - Math.max(0, i - 1))));
  const R = sigma * sigma;
  const xs: [number, number][] = [];
  const Ps: [number, number, number][] = []; // p00, p01, p11
  const xp: [number, number][] = [];
  const Pp: [number, number, number][] = [];
  let x: [number, number] = [values[0], 0];
  let P: [number, number, number] = [R, 0, 1];
  xs.push(x); Ps.push(P); xp.push(x); Pp.push(P);
  for (let i = 1; i < n; i++) {
    const qi = q * (1 + gain * speed[i] * speed[i]);
    const q00 = (qi * dt ** 3) / 3, q01 = (qi * dt ** 2) / 2, q11 = qi * dt;
    // Predict.
    const px: [number, number] = [x[0] + dt * x[1], x[1]];
    const p00 = P[0] + 2 * dt * P[1] + dt * dt * P[2] + q00;
    const p01 = P[1] + dt * P[2] + q01;
    const p11 = P[2] + q11;
    xp.push(px); Pp.push([p00, p01, p11]);
    // Update.
    const s = p00 + R;
    const k0 = p00 / s, k1 = p01 / s;
    const innov = values[i] - px[0];
    x = [px[0] + k0 * innov, px[1] + k1 * innov];
    P = [(1 - k0) * p00, (1 - k0) * p01, p11 - k1 * p01];
    xs.push(x); Ps.push(P);
  }
  const out = new Array<number>(n);
  let sm = xs[n - 1];
  out[n - 1] = sm[0];
  for (let i = n - 2; i >= 0; i--) {
    const Pf = Ps[i];
    const Pn = Pp[i + 1];
    // C = Pf * F^T * Pn^-1, with F = [[1, dt], [0, 1]].
    const a00 = Pf[0] + dt * Pf[1], a01 = Pf[1];
    const a10 = Pf[1] + dt * Pf[2], a11 = Pf[2];
    const det = Pn[0] * Pn[2] - Pn[1] * Pn[1];
    if (Math.abs(det) < 1e-18) { out[i] = xs[i][0]; sm = xs[i]; continue; }
    const i00 = Pn[2] / det, i01 = -Pn[1] / det, i11 = Pn[0] / det;
    const c00 = a00 * i00 + a01 * i01, c01 = a00 * i01 + a01 * i11;
    const c10 = a10 * i00 + a11 * i01, c11 = a10 * i01 + a11 * i11;
    const d0 = sm[0] - xp[i + 1][0], d1 = sm[1] - xp[i + 1][1];
    sm = [xs[i][0] + c00 * d0 + c01 * d1, xs[i][1] + c10 * d0 + c11 * d1];
    out[i] = sm[0];
  }
  return out;
}

/** Quadratic least-squares fit of the points near `at`, read at `at`. This is how a value at a key event is read: it uses several frames and allows for the curve. */
export function fitAt(values: (number | null)[], at: number, half = 2): { value: number; slope: number; residual: number; used: number } | null {
  const c = Math.round(at);
  const pts: [number, number][] = [];
  for (let i = c - half; i <= c + half; i++) {
    const v = values[i];
    if (i >= 0 && i < values.length && v !== null && v !== undefined) pts.push([i - at, v]);
  }
  if (pts.length < 3) return null;
  // Solve the 3x3 normal equations for y = a + b t + c t^2.
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0;
  for (const [t, y] of pts) { s0++; s1 += t; s2 += t * t; s3 += t ** 3; s4 += t ** 4; y0 += y; y1 += t * y; y2 += t * t * y; }
  const M = [[s0, s1, s2, y0], [s1, s2, s3, y1], [s2, s3, s4, y2]];
  for (let col = 0; col < 3; col++) {
    let piv = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-12) {
      // Too few distinct points for a curve: use the mean.
      const mean = y0 / s0;
      return { value: mean, slope: 0, residual: 0, used: pts.length };
    }
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < 3; r++) {
      if (r === col) continue;
      const f = M[r][col] / M[col][col];
      for (let k = col; k < 4; k++) M[r][k] -= f * M[col][k];
    }
  }
  const a = M[0][3] / M[0][0], b = M[1][3] / M[1][1], cc = M[2][3] / M[2][2];
  let ss = 0;
  for (const [t, y] of pts) ss += (y - (a + b * t + cc * t * t)) ** 2;
  return { value: a, slope: b, residual: Math.sqrt(ss / Math.max(1, pts.length - 3)), used: pts.length };
}

/**
 * When a foot lands, as a time in frames, from the heights of its ankle above the ground.
 * Fits a straight descent followed by a flat stretch and returns where they meet, found to a twentieth of a frame
 * by trying every meeting point and keeping the one that leaves the least misfit. It reads every frame in the
 * window, so single noisy frames do not move it, and it does not wait for the smoothed ankle to settle.
 */
export function fitLanding(height: number[], from: number, to: number): { time: number; floor: number; slope: number; rms: number } | null {
  const lo = Math.max(0, from), hi = Math.min(height.length - 1, to);
  if (hi - lo < 4) return null;
  let best: { time: number; floor: number; slope: number; rms: number } | null = null;
  for (let t0 = lo + 1; t0 <= hi - 1; t0 += 0.05) {
    // h = floor + slope * max(0, t0 - i): linear in (floor, slope) for a given t0.
    let n = 0, sx = 0, sxx = 0, sy = 0, sxy = 0;
    for (let i = lo; i <= hi; i++) {
      const x = Math.max(0, t0 - i);
      n++; sx += x; sxx += x * x; sy += height[i]; sxy += x * height[i];
    }
    const det = n * sxx - sx * sx;
    if (Math.abs(det) < 1e-9) continue;
    const slope = (n * sxy - sx * sy) / det;
    const floor = (sy - slope * sx) / n;
    if (slope <= 0) continue;
    let ss = 0;
    for (let i = lo; i <= hi; i++) ss += (height[i] - floor - slope * Math.max(0, t0 - i)) ** 2;
    const rms = Math.sqrt(ss / n);
    if (!best || rms < best.rms) best = { time: t0, floor, slope, rms };
  }
  return best;
}

/** Time of the top of a peak, in frames, from a least-squares parabola over the 2*half+1 frames around `centre`. */
export function peakTime(values: number[], centre: number, half = 2): { time: number; curvature: number } {
  const lo = Math.max(0, centre - half), hi = Math.min(values.length - 1, centre + half);
  if (hi - lo < 2) return { time: centre, curvature: 0 };
  let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, y0 = 0, y1 = 0, y2 = 0;
  for (let i = lo; i <= hi; i++) {
    const t = i - centre, y = values[i];
    s0++; s1 += t; s2 += t * t; s3 += t ** 3; s4 += t ** 4; y0 += y; y1 += t * y; y2 += t * t * y;
  }
  // Normal equations for y = a + b t + c t^2, solved by Cramer's rule.
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const A = [[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]];
  const d = det(A);
  if (Math.abs(d) < 1e-12) return { time: centre, curvature: 0 };
  const b = det([[s0, y0, s2], [s1, y1, s3], [s2, y2, s4]]) / d;
  const c = det([[s0, s1, y0], [s1, s2, y1], [s2, s3, y2]]) / d;
  if (c >= 0) return { time: centre, curvature: 0 };
  return { time: centre + Math.max(-1, Math.min(1, -b / (2 * c))), curvature: -c };
}

/**
 * Where a series changes slope, in frames: a straight line that meets another straight line, with the meeting
 * point found to a twentieth of a frame by least squares. Used for a foot landing, where the ankle comes down
 * at speed and then stops. Needs the first slope to be lower than the second, so a landing and not a lift.
 */
export function fitHinge(values: number[], from: number, to: number): { time: number; before: number; after: number; rms: number } | null {
  const lo = Math.max(0, from), hi = Math.min(values.length - 1, to);
  if (hi - lo < 5) return null;
  let best: { time: number; before: number; after: number; rms: number } | null = null;
  for (let t0 = lo + 1.5; t0 <= hi - 1.5; t0 += 0.05) {
    // y = c + m1 * min(0, i - t0) + m2 * max(0, i - t0): three unknowns, linear.
    const rows: [number, number, number, number][] = [];
    for (let i = lo; i <= hi; i++) rows.push([1, Math.min(0, i - t0), Math.max(0, i - t0), values[i]]);
    const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const r = [0, 0, 0];
    for (const row of rows) for (let a = 0; a < 3; a++) { r[a] += row[a] * row[3]; for (let b = 0; b < 3; b++) N[a][b] += row[a] * row[b]; }
    const det3 = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
    const d = det3(N);
    if (Math.abs(d) < 1e-12) continue;
    const sol = [0, 1, 2].map((k) => det3(N.map((rowv, a) => rowv.map((v, b) => (b === k ? r[a] : v)))) / d);
    const [, m1, m2] = sol;
    if (!(m1 < m2)) continue;
    let ss = 0;
    for (const row of rows) ss += (row[3] - (sol[0] + m1 * row[1] + m2 * row[2])) ** 2;
    const rms = Math.sqrt(ss / rows.length);
    if (!best || rms < best.rms) best = { time: t0, before: m1, after: m2, rms };
  }
  return best;
}

/**
 * The value of a series at a moment where its slope changes (a foot landing), from two straight lines that meet at `at`.
 * Smoothing blunts a corner and a curve fitted across it is pulled off, so neither is used here: every frame in
 * the window helps fix the two lines, and the value is where they meet.
 */
export function kinkValue(values: (number | null)[], at: number, half: number): { value: number; slope: number; residual: number; used: number } | null {
  const pts: [number, number][] = [];
  for (let i = Math.ceil(at - half); i <= Math.floor(at + half); i++) {
    const v = values[i];
    if (i >= 0 && i < values.length && v !== null && v !== undefined) pts.push([i, v]);
  }
  const before = pts.filter(([i]) => i < at).length;
  if (pts.length < 5 || before < 2 || pts.length - before < 2) return null;
  const N = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const r = [0, 0, 0];
  for (const [i, y] of pts) {
    const row = [1, Math.min(0, i - at), Math.max(0, i - at)];
    for (let a = 0; a < 3; a++) { r[a] += row[a] * y; for (let b = 0; b < 3; b++) N[a][b] += row[a] * row[b]; }
  }
  const det3 = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const d = det3(N);
  if (Math.abs(d) < 1e-12) return null;
  const sol = [0, 1, 2].map((k) => det3(N.map((rowv, a) => rowv.map((v, b) => (b === k ? r[a] : v)))) / d);
  let ss = 0;
  for (const [i, y] of pts) ss += (y - (sol[0] + sol[1] * Math.min(0, i - at) + sol[2] * Math.max(0, i - at))) ** 2;
  return { value: sol[0], slope: Math.max(Math.abs(sol[1]), Math.abs(sol[2])), residual: Math.sqrt(ss / Math.max(1, pts.length - 3)), used: pts.length };
}
