// Pure overlay geometry for the real-clip replay. No DOM: the canvas code calls these and only draws what they return.
import type { BallSample, Pt } from './types';

export type Rect = { x: number; y: number; w: number; h: number };

/** Where a video of vw by vh sits inside a canvas of cw by ch with object-fit: contain. Overlays are drawn inside this, so they stay on the picture. */
export function containRect(vw: number, vh: number, cw: number, ch: number): Rect {
  if (!(vw > 0 && vh > 0 && cw > 0 && ch > 0)) return { x: 0, y: 0, w: Math.max(cw, 0), h: Math.max(ch, 0) };
  const scale = Math.min(cw / vw, ch / vh);
  const w = vw * scale, h = vh * scale;
  return { x: (cw - w) / 2, y: (ch - h) / 2, w, h };
}

export const toCanvas = (p: Pt, r: Rect): Pt => ({ x: r.x + p.x * r.w, y: r.y + p.y * r.h });

/** The frame number a time falls in. Times sit at frame starts, so 1e-6 stops a float 2.9999 landing in frame 2. */
export const frameAt = (t: number, fps: number): number => Math.max(0, Math.floor(t * fps + 1e-6));
export const timeOfFrame = (frame: number, fps: number): number => frame / fps;

/**
 * One frame forward or back. The result is the middle of the frame, so a seek never lands on a boundary and shows the neighbour.
 * It never leaves the clip.
 */
export function stepTime(t: number, dir: 1 | -1, fps: number, duration: number): number {
  const last = Math.max(0, Math.ceil(duration * fps) - 1);
  const next = Math.min(last, Math.max(0, frameAt(t, fps) + dir));
  return Math.min(Math.max(0, duration - 1e-3), (next + 0.5) / fps);
}

export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** Linear value between samples; null outside the sampled span plus `slack` seconds. */
export function sampleAt<T extends { t: number }>(samples: T[], t: number, lerp: (a: T, b: T, k: number) => T, slack = 0.08): T | null {
  if (!samples.length) return null;
  if (t < samples[0].t - slack || t > samples[samples.length - 1].t + slack) return null;
  if (t <= samples[0].t) return samples[0];
  const last = samples[samples.length - 1];
  if (t >= last.t) return last;
  let lo = 0, hi = samples.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (samples[mid].t <= t) lo = mid; else hi = mid; }
  const a = samples[lo], b = samples[hi];
  const span = b.t - a.t;
  return span <= 0 ? a : lerp(a, b, (t - a.t) / span);
}

/** Centripetal Catmull-Rom through the points, `per` points per span: a smooth line that does not overshoot and passes through every sample. */
export function smoothPath(points: Pt[], per = 6): Pt[] {
  const n = points.length;
  if (n < 3) return points.slice();
  const out: Pt[] = [];
  const alpha = 0.5;
  const dist = (a: Pt, b: Pt) => Math.max(1e-6, Math.hypot(b.x - a.x, b.y - a.y) ** alpha);
  for (let i = 0; i < n - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(n - 1, i + 2)];
    const t0 = 0, t1 = t0 + dist(p0, p1), t2 = t1 + dist(p1, p2), t3 = t2 + dist(p2, p3);
    for (let s = 0; s < per; s++) {
      const t = t1 + ((t2 - t1) * s) / per;
      const a = (k: 'x' | 'y') => ((t1 - t) / (t1 - t0)) * p0[k] + ((t - t0) / (t1 - t0)) * p1[k];
      const b = (k: 'x' | 'y') => ((t2 - t) / (t2 - t1)) * p1[k] + ((t - t1) / (t2 - t1)) * p2[k];
      const c = (k: 'x' | 'y') => ((t3 - t) / (t3 - t2)) * p2[k] + ((t - t2) / (t3 - t2)) * p3[k];
      const ab = (k: 'x' | 'y') => ((t2 - t) / (t2 - t0)) * a(k) + ((t - t0) / (t2 - t0)) * b(k);
      const bc = (k: 'x' | 'y') => ((t3 - t) / (t3 - t1)) * b(k) + ((t - t1) / (t3 - t1)) * c(k);
      out.push({ x: ((t2 - t) / (t2 - t1)) * ab('x') + ((t - t1) / (t2 - t1)) * bc('x'), y: ((t2 - t) / (t2 - t1)) * ab('y') + ((t - t1) / (t2 - t1)) * bc('y') });
    }
  }
  out.push(points[n - 1]);
  return out;
}

export type PathRun = { style: 'solid' | 'dotted'; points: Pt[] };

/**
 * Splits the ball's samples into runs to draw: a solid run where the tracker was sure (conf at or above `gate`) and the gap to the
 * next sample is short, a dotted run everywhere else (low confidence, or a gap in the detections bridged). Neighbouring runs share
 * their joining point, so the line has no break. A dotted run is never drawn as a confident one.
 */
export function pathRuns(samples: BallSample[], gate: number, maxGapS: number): PathRun[] {
  const pts = samples.filter((s) => Number.isFinite(s.x) && Number.isFinite(s.y));
  if (pts.length < 2) return [];
  const runs: PathRun[] = [];
  let cur: PathRun | null = null;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const sure = a.conf >= gate && b.conf >= gate && b.t - a.t <= maxGapS;
    const style: PathRun['style'] = sure ? 'solid' : 'dotted';
    if (!cur || cur.style !== style) {
      cur = { style, points: [{ x: a.x, y: a.y }] };
      runs.push(cur);
    }
    cur.points.push({ x: b.x, y: b.y });
  }
  return runs;
}

/** The samples already passed at time t, plus the exact position between samples at t, so the line grows with the clip. */
export function ballUpTo(samples: BallSample[], t: number): BallSample[] {
  const done = samples.filter((s) => s.t <= t);
  const next = samples.find((s) => s.t > t);
  const prev = done[done.length - 1];
  if (prev && next && next.t - prev.t < 0.2) {
    const k = (t - prev.t) / (next.t - prev.t);
    done.push({ t, x: prev.x + (next.x - prev.x) * k, y: prev.y + (next.y - prev.y) * k, conf: Math.min(prev.conf, next.conf) });
  }
  return done;
}

/** 1 at the newest end, falling to 0 over `life` seconds. Used to fade the bat trail. */
export const trailAlpha = (age: number, life: number): number => (age < 0 || age > life ? 0 : (1 - age / life) ** 1.6);

export type BallLine = {
  /** The smoothed line: `per` points for every span between two samples, then the last sample. */
  points: Pt[];
  per: number;
  /** One style per span between samples. */
  spans: Array<'solid' | 'dotted'>;
  /** Time of each sample, so the line can be drawn up to the clip time. */
  times: number[];
};

/** Built once per ball. Each frame then only picks how much of it to draw, so drawing stays cheap at 60 fps. */
export function ballLine(samples: BallSample[], gate: number, maxGapS: number, per = 5): BallLine | null {
  const pts = samples.filter((s) => Number.isFinite(s.x) && Number.isFinite(s.y));
  if (pts.length < 2) return null;
  const spans = pts.slice(1).map((b, i) => (pts[i].conf >= gate && b.conf >= gate && b.t - pts[i].t <= maxGapS ? 'solid' : 'dotted') as 'solid' | 'dotted');
  return { points: smoothPath(pts.map((s) => ({ x: s.x, y: s.y })), per), per, spans, times: pts.map((s) => s.t) };
}

/** The part of a built line passed by time t, as runs of one style each, ending exactly at the ball's position at t. */
export function lineUpTo(line: BallLine, t: number): PathRun[] {
  const { times, per, spans, points } = line;
  if (t <= times[0]) return [];
  let span = 0;
  while (span < spans.length - 1 && times[span + 1] <= t) span++;
  const frac = t >= times[times.length - 1] ? 1 : Math.min(1, Math.max(0, (t - times[span]) / Math.max(1e-6, times[span + 1] - times[span])));
  const runs: PathRun[] = [];
  let cur: PathRun | null = null;
  for (let s = 0; s <= span; s++) {
    const from = s * per;
    const to = s === span ? from + Math.ceil(frac * per) : from + per;
    const slice = points.slice(from, Math.min(points.length, to + 1));
    if (!cur || cur.style !== spans[s]) { cur = { style: spans[s], points: slice.slice() }; runs.push(cur); } else cur.points.push(...slice.slice(1));
  }
  return runs;
}

export type PoseLike = { t: number; lm: Array<{ x: number; y: number; visibility?: number }> };

/** The body at time t, between two pose readings: each joint moves in a straight line, and is only as sure as the less sure of the two. */
export function poseAt(pose: PoseLike[], t: number, maxGapS = 0.1): PoseLike['lm'] | null {
  const hit = sampleAt(pose, t, (a, b, k) => ({
    t,
    lm: a.lm.map((p, i) => ({ x: p.x + (b.lm[i].x - p.x) * k, y: p.y + (b.lm[i].y - p.y) * k, visibility: Math.min(p.visibility ?? 0, b.lm[i].visibility ?? 0) })),
  }), maxGapS);
  if (!hit) return null;
  // sampleAt bridges any gap; a long gap in the readings is not bridged here
  const after = pose.find((p) => p.t >= t);
  const before = [...pose].reverse().find((p) => p.t <= t);
  if (after && before && after.t - before.t > maxGapS) return null;
  return hit.lm;
}
