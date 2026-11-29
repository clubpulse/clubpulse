import { BALL_RADIUS, DRAG_C, G, wls } from './physics';
import type { Gauss, Prior, Vec3 } from './types';

export type Pt = { t: number; p: Vec3 };
export type Sig = { lat: number; h: number; depth: number };

/** One axis fitted on the two sides of the bounce: position at the bounce and the velocity just before and just after it. */
export type AxisFit = { b: number; vp: number; vq: number; cov: number[][] };
/** The up axis has no free position at the bounce: the ball's centre is a radius above the ground there. */
export type UpFit = { vp: number; vq: number; cov: number[][] };

export type BounceFit = {
  tb: number;
  /** One sigma of the bounce time, seconds: where the fit's chi-squared rises by one. */
  sigmaTb: number;
  x: AxisFit;
  z: AxisFit;
  y: UpFit;
  chi2: number;
  nPre: number;
  nPost: number;
};

export type Accel = { pre: Vec3; post: Vec3 };

const PRE_WINDOW = 0.15;
const PRE_MAX = 14;

const drag = (v: Vec3, c: number): Vec3 => {
  const s = Math.hypot(v[0], v[1], v[2]);
  return [-c * s * v[0], -G - c * s * v[1], -c * s * v[2]];
};

export type Hint = { vp: Vec3; vq: Vec3 };

function solveAt(pts: Pt[], tb: number, sig: Sig, acc: Accel, prior: Prior | null, hint: Hint | null): Omit<BounceFit, 'sigmaTb'> | null {
  const pre = pts.filter((q) => q.t < tb && q.t >= tb - PRE_WINDOW).slice(-PRE_MAX);
  const post = pts.filter((q) => q.t >= tb);
  if (pre.length < 3 || post.length < 1) return null;
  const axis = (idx: 0 | 2, s: number, kind: 'x' | 'z'): { fit: AxisFit; chi2: number } | null => {
    const rows: number[][] = [];
    const y: number[] = [];
    const sg: number[] = [];
    for (const q of pre) { const tau = q.t - tb; rows.push([1, tau, 0]); y.push(q.p[idx] - 0.5 * acc.pre[idx] * tau * tau); sg.push(s); }
    for (const q of post) { const tau = q.t - tb; rows.push([1, 0, tau]); y.push(q.p[idx] - 0.5 * acc.post[idx] * tau * tau); sg.push(s); }
    const data = wls(rows, y, sg);
    if (!data) return null;
    let fit = data;
    if (prior && hint) {
      const vzp = hint.vp[2];
      const r = [...rows];
      const yy = [...y];
      const ss = [...sg];
      if (kind === 'x') {
        r.push([0, -prior.rz.m, 1]);
        yy.push(prior.k.m * vzp);
        ss.push(Math.sqrt((hint.vp[0] ** 2) * prior.rz.v + (vzp ** 2) * prior.k.v + 1e-8));
      } else {
        r.push([0, -prior.rz.m, 1]);
        yy.push(0);
        ss.push(Math.sqrt((hint.vp[2] ** 2) * prior.rz.v + 1e-8));
      }
      const withPrior = wls(r, yy, ss);
      if (!withPrior) return null;
      fit = withPrior;
    }
    return { fit: { b: fit.x[0], vp: fit.x[1], vq: fit.x[2], cov: fit.cov }, chi2: data.chi2 };
  };
  const ax = axis(0, sig.lat, 'x');
  const az = axis(2, sig.depth, 'z');
  if (!ax || !az) return null;
  // Up: y = r + v tau + a tau^2 / 2 on each side; one free velocity per side.
  const rows: number[][] = [];
  const y: number[] = [];
  const sg: number[] = [];
  for (const q of pre) { const tau = q.t - tb; rows.push([tau, 0]); y.push(q.p[1] - BALL_RADIUS - 0.5 * acc.pre[1] * tau * tau); sg.push(sig.h); }
  for (const q of post) { const tau = q.t - tb; rows.push([0, tau]); y.push(q.p[1] - BALL_RADIUS - 0.5 * acc.post[1] * tau * tau); sg.push(sig.h); }
  const dataY = wls(rows, y, sg);
  if (!dataY) return null;
  if (!(dataY.x[0] < 0 && dataY.x[1] > 0)) return null;
  let upFit = dataY;
  if (prior && hint) {
    const withPrior = wls([...rows, [prior.e.m, 1]], [...y, 0], [...sg, Math.sqrt((hint.vp[1] ** 2) * prior.e.v + 1e-8)]);
    if (withPrior) upFit = withPrior;
  }
  return {
    tb,
    x: ax.fit,
    z: az.fit,
    y: { vp: upFit.x[0], vq: upFit.x[1], cov: upFit.cov },
    chi2: ax.chi2 + az.chi2 + dataY.chi2,
    nPre: pre.length,
    nPost: post.length,
  };
}

function search(pts: Pt[], sig: Sig, acc: Accel): { best: Omit<BounceFit, 'sigmaTb'>; sigmaTb: number } | null {
  let k = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i].p[1] < pts[k].p[1]) k = i;
  const gaps = pts.slice(1).map((q, i) => q.t - pts[i].t).sort((a, b) => a - b);
  const dt = gaps[Math.floor(gaps.length / 2)] ?? 0.01;
  const step = dt / 30;
  const list: { tb: number; chi2: number }[] = [];
  let best: Omit<BounceFit, 'sigmaTb'> | null = null;
  for (let tb = pts[k].t - dt; tb <= pts[k].t + dt + 1e-9; tb += step) {
    const f = solveAt(pts, tb, sig, acc, null, null);
    if (!f) continue;
    list.push({ tb, chi2: f.chi2 });
    if (!best || f.chi2 < best.chi2) best = f;
  }
  if (!best) return null;
  const lim = best.chi2 + 1;
  let lo = best.tb;
  let hi = best.tb;
  for (const c of list) if (c.chi2 <= lim) { lo = Math.min(lo, c.tb); hi = Math.max(hi, c.tb); }
  const sigmaTb = Math.min(dt / 2, Math.max(dt / 25, (hi - lo) / 2));
  return { best, sigmaTb };
}

/** The data-only search, kept so a prior can be applied at the same bounce time without searching again. */
export type Search = { data: BounceFit; acc: Accel; hint: Hint; c: number };

/**
 * Two ballistic arcs, before and after the bounce, joined at the ground. The bounce time comes from the data alone (a search over where the arcs
 * meet the ground). Air drag, at its usual size, is taken out of each side using that side's own speed.
 */
export function searchBounce(pts: Pt[], sig: Sig, c = DRAG_C): Search | null {
  let acc: Accel = { pre: [0, -G, 0], post: [0, -G, 0] };
  let s = search(pts, sig, acc);
  if (!s) return null;
  for (let pass = 0; pass < 2; pass++) {
    const f = s.best;
    acc = { pre: drag([f.x.vp, f.y.vp, f.z.vp], c), post: drag([f.x.vq, f.y.vq, f.z.vq], c) };
    const next = search(pts, sig, acc);
    if (!next) break;
    s = next;
  }
  const best = s.best;
  return {
    data: { ...best, sigmaTb: s.sigmaTb },
    acc,
    hint: { vp: [best.x.vp, best.y.vp, best.z.vp], vq: [best.x.vq, best.y.vq, best.z.vq] },
    c,
  };
}

/** The same bounce with the prior added: the post-bounce velocity is pulled toward what the prior expects, in proportion to how sure it is. */
export function withPrior(pts: Pt[], sig: Sig, s: Search, prior: Prior): BounceFit | null {
  const f = solveAt(pts, s.data.tb, sig, s.acc, prior, s.hint);
  return f ? { ...f, sigmaTb: s.data.sigmaTb, chi2: s.data.chi2 } : null;
}

/** The same fit refitted with the bounce time moved, for the effect of timing error on the prediction. */
export function refitAt(pts: Pt[], sig: Sig, tb: number, like: BounceFit, c: number, prior: Prior | null, hintFrom?: BounceFit): BounceFit | null {
  const acc: Accel = {
    pre: drag([like.x.vp, like.y.vp, like.z.vp], c),
    post: drag([like.x.vq, like.y.vq, like.z.vq], c),
  };
  const h = hintFrom ?? like;
  const hint: Hint = { vp: [h.x.vp, h.y.vp, h.z.vp], vq: [h.x.vq, h.y.vq, h.z.vq] };
  const f = solveAt(pts, tb, sig, acc, prior, hint);
  return f ? { ...f, sigmaTb: like.sigmaTb } : null;
}

/** What the ball did at the bounce, from a fit, with the one-sigma of each number. */
export function behaviourOf(f: BounceFit): { e: Gauss; rz: Gauss; k: Gauss; speedPre: number } {
  const vq = (a: { cov: number[][] }, i: number) => Math.max(1e-12, a.cov[i][i]);
  const rz = f.z.vq / f.z.vp;
  const vrz = (vq(f.z, 2) + rz * rz * vq(f.z, 1)) / (f.z.vp * f.z.vp);
  const e = f.y.vq / -f.y.vp;
  const ve = (Math.max(1e-12, f.y.cov[1][1]) + e * e * Math.max(1e-12, f.y.cov[0][0])) / (f.y.vp * f.y.vp);
  const k = (f.x.vq - rz * f.x.vp) / f.z.vp;
  const vk = (vq(f.x, 2) + rz * rz * vq(f.x, 1) + f.x.vp * f.x.vp * vrz) / (f.z.vp * f.z.vp);
  return { e: { m: e, v: ve }, rz: { m: rz, v: vrz }, k: { m: k, v: vk }, speedPre: Math.hypot(f.x.vp, f.y.vp, f.z.vp) };
}
