/**
 * The exact contact still. The swing (the body and hands) only says roughly when the ball was hit: it narrows the search to a short
 * window. Inside that window every frame of the clip is looked at, and contact is the first frame where the ball touches the bat line
 * that was measured from the picture (bat-line.ts), not a guess from the forearm.
 *
 * When the ball or the bat cannot be seen, nothing is claimed: the swing-based time is kept and labelled as estimated.
 */
import { findBatLine, minBatShare, toGray, type Pt } from '@/lib/analysis/bat-line';
import { findCandidates, type BallColour } from '@/lib/analysis/ball-track';
import { handsAt, bodyAt } from '@/lib/analysis/bat-read';
import type { Landmark } from '@/lib/analysis/pose-metrics';

/** How far before and after the swing's contact time every frame is looked at, in seconds. Far clips often put the estimate early, so the window reaches further after it. */
export const SCAN_BEFORE = 0.3;
export const SCAN_AFTER = 0.8;
/** The bat's half width as a share of its length (a bat is about 0.11 m wide and 0.96 m long) */
export const BAT_HALF_WIDTH = 0.06;
/** A ball that moved further than this many ball widths between two frames is not the same ball */
const MAX_JUMP_BALLS = 40;

export type BatLine = { handle: Pt; toe: Pt };
export type BallDot = { x: number; y: number; r: number };
/** One frame of the scan. Positions are in the same units for ball and bat (pixels or fractions of the picture, but not mixed). */
export type ScanFrame = { t: number; ball: BallDot | null; bat: BatLine | null };

export type ContactStill = {
  /** Seconds into the clip of the still to show */
  time: number;
  /** 'ball': the first frame the ball touches the measured bat. 'estimated': taken from the swing, no ball contact is claimed. */
  kind: 'ball' | 'estimated';
  /** Why it is only an estimate, for the log */
  why?: string;
  /** Ball centre in the same units as the scan, when contact was the ball on the bat */
  ball?: { x: number; y: number };
};

function nearestOnSegment(p: Pt, a: Pt, b: Pt): { d: number; u: number } {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const u = len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0;
  return { d: Math.hypot(p.x - (a.x + u * dx), p.y - (a.y + u * dy)), u };
}

const length = (l: BatLine) => Math.hypot(l.toe.x - l.handle.x, l.toe.y - l.handle.y);

/** Whether the ball (a circle) touches the bat (a segment with a width). The ball must be past the hands: the handle is not the blade. */
export function touches(ball: BallDot, bat: BatLine): boolean {
  const { d, u } = nearestOnSegment(ball, bat.handle, bat.toe);
  return u >= 0.3 && d <= ball.r + BAT_HALF_WIDTH * length(bat);
}

/** Whether the path the ball took between two frames crossed the bat line (a fast ball can pass the bat between frames). */
function crossed(from: BallDot, to: BallDot, bat: BatLine): boolean {
  const o = (a: Pt, b: Pt, c: Pt) => Math.sign((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x));
  const a = from, b = to, c = bat.handle, d = bat.toe;
  if (o(a, b, c) === o(a, b, d) || o(c, d, a) === o(c, d, b)) return false;
  return nearestOnSegment(to, bat.handle, bat.toe).u >= 0.3 || nearestOnSegment(from, bat.handle, bat.toe).u >= 0.3;
}

/** The bat line at time t, taken from the nearest frames that measured one, moved between them in a straight line. */
export function batLineAt(frames: ScanFrame[], t: number): BatLine | null {
  const measured = frames.filter((f) => f.bat);
  if (measured.length === 0) return null;
  const before = [...measured].reverse().find((f) => f.t <= t);
  const after = measured.find((f) => f.t >= t);
  if (before && after && after.t > before.t) {
    const u = (t - before.t) / (after.t - before.t);
    const mix = (p: Pt, q: Pt): Pt => ({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u });
    return { handle: mix(before.bat!.handle, after.bat!.handle), toe: mix(before.bat!.toe, after.bat!.toe) };
  }
  const near = [before, after].filter(Boolean).sort((p, q) => Math.abs(p!.t - t) - Math.abs(q!.t - t))[0];
  // A bat measured further than a tenth of a second away says nothing about this frame
  return near && Math.abs(near.t - t) <= 0.1 ? near.bat : null;
}

/**
 * Picks the contact from a scan of the frames in time order. `estimate` is the swing's time: used, and labelled as estimated,
 * when no frame has the ball on the bat.
 */
export function pickContact(frames: ScanFrame[], estimate: number): ContactStill {
  const sorted = [...frames].sort((a, b) => a.t - b.t);
  const seenBall = sorted.filter((f) => f.ball).length;
  if (seenBall === 0) return { time: estimate, kind: 'estimated', why: 'the ball was not seen' };
  if (!sorted.some((f) => f.bat)) return { time: estimate, kind: 'estimated', why: 'the bat was not measured' };
  let prev: ScanFrame | null = null;
  for (const f of sorted) {
    const bat = f.bat ?? batLineAt(sorted, f.t);
    if (f.ball && bat) {
      if (touches(f.ball, bat)) return { time: f.t, kind: 'ball', ball: { x: f.ball.x, y: f.ball.y } };
      // Only a frame next to the one before it can have been crossed between
      if (prev?.ball && f.t - prev.t <= 0.06 && Math.hypot(f.ball.x - prev.ball.x, f.ball.y - prev.ball.y) <= MAX_JUMP_BALLS * f.ball.r && crossed(prev.ball, f.ball, bat)) {
        return { time: f.t, kind: 'ball', ball: { x: f.ball.x, y: f.ball.y } };
      }
    }
    prev = f;
  }
  return { time: estimate, kind: 'estimated', why: 'the ball never reached the bat in the frames seen' };
}

/** The label under the still: only a ball-on-bat time says so. */
export const contactLabel = (still: ContactStill | null | undefined): string => (still?.kind === 'ball' ? 'Ball on bat' : 'At contact (estimated)');

const COLOURS: BallColour[] = ['red', 'white', 'pink', 'yellow'];

export type ScanOptions = {
  video: HTMLVideoElement;
  /** The swing's contact time: only the middle of the window */
  estimate: number;
  seekTo: (video: HTMLVideoElement, time: number, wait?: boolean) => Promise<void>;
  frames: Landmark[][];
  times: number[];
  batterPx: number;
  /** Frames a second the clip was filmed at, when known; otherwise every sixtieth of a second is looked at */
  fps: number | null;
  log: boolean;
};

/**
 * Looks at every frame around the swing's contact time, finds the bat line and the ball in each, and picks the first touch.
 * Never throws: any failure gives the swing's estimate, labelled as such.
 */
export async function scanContact(o: ScanOptions): Promise<ContactStill> {
  const { video } = o;
  try {
    const w = video.videoWidth, h = video.videoHeight;
    const duration = Number.isFinite(video.duration) ? video.duration : o.estimate + 1;
    const step = 1 / Math.min(120, Math.max(30, o.fps && o.fps > 0 ? o.fps : 60));
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { time: o.estimate, kind: 'estimated', why: 'no canvas' };
    const mid = handsAt(o.frames, o.times, o.estimate, w, h);
    if (!mid) return { time: o.estimate, kind: 'estimated', why: 'hands not found' };
    const from = Math.max(0, o.estimate - SCAN_BEFORE), to = Math.min(duration - 0.02, o.estimate + SCAN_AFTER);
    // One fixed area that holds the hands for the whole window, so the same pixels are compared frame to frame
    const radius = 0.9 * o.batterPx;
    let lo = { x: mid.hands.x, y: mid.hands.y }, hi = { x: mid.hands.x, y: mid.hands.y };
    for (let t = from; t <= to; t += 0.05) {
      const hd = handsAt(o.frames, o.times, t, w, h);
      if (hd) { lo = { x: Math.min(lo.x, hd.hands.x), y: Math.min(lo.y, hd.hands.y) }; hi = { x: Math.max(hi.x, hd.hands.x), y: Math.max(hi.y, hd.hands.y) }; }
    }
    const x0 = Math.max(0, Math.round(lo.x - radius)), y0 = Math.max(0, Math.round(lo.y - radius));
    const cw = Math.min(w, Math.round(hi.x + radius)) - x0, ch = Math.min(h, Math.round(hi.y + radius)) - y0;
    if (cw < 40 || ch < 40) return { time: o.estimate, kind: 'estimated', why: 'hands at the edge of the picture' };
    const scale = Math.min(1, 640 / Math.max(cw, ch));
    canvas.width = Math.round(cw * scale);
    canvas.height = Math.round(ch * scale);
    const minR = Math.max(2, 0.012 * o.batterPx * scale), maxR = Math.max(minR + 2, 0.05 * o.batterPx * scale);

    const scan: ScanFrame[] = [];
    const previous: Record<string, Uint8Array | null> = {};
    for (let t = from; t <= to; t += step) {
      try { await o.seekTo(video, t, true); } catch { continue; }
      ctx.drawImage(video, x0, y0, cw, ch, 0, 0, canvas.width, canvas.height);
      const px = ctx.getImageData(0, 0, canvas.width, canvas.height);

      // The bat, as in the bat read: found from the picture around the hands at this frame
      let bat: BatLine | null = null;
      const at = handsAt(o.frames, o.times, t, w, h);
      if (at) {
        const anchor = { x: (at.hands.x - x0) * scale, y: (at.hands.y - y0) * scale };
        const avoid = at.elbows.map((e) => ({ x: (e.x - x0) * scale, y: (e.y - y0) * scale }));
        const bodyPx = bodyAt(o.frames, o.times, t, w, h);
        const body = bodyPx?.map((p) => ({ x: (p.x - x0) * scale, y: (p.y - y0) * scale }));
        const found = findBatLine({ data: toGray(px.data, canvas.width, canvas.height), width: canvas.width, height: canvas.height }, anchor, { batterPx: o.batterPx * scale, avoid, body, source: 'handAnchor', minShare: minBatShare(o.batterPx / h) });
        if (found.ok) bat = { handle: found.handle, toe: found.toe };
      }

      // The ball: the biggest moving ball-coloured round thing, the same colours the ball tracker knows
      let ball: BallDot | null = null;
      let best = 0;
      for (const colour of COLOURS) {
        const mask = new Uint8Array(canvas.width * canvas.height);
        const found = findCandidates(px.data, canvas.width, canvas.height, previous[colour] ?? null, mask, { ball: colour, minRadius: minR, maxRadius: maxR });
        previous[colour] = mask;
        for (const c of found) if (c.confidence > best) { best = c.confidence; ball = { x: c.x, y: c.y, r: c.radius }; }
      }
      scan.push({ t, ball, bat });
    }
    const picked = pickContact(scan, o.estimate);
    if (picked.ball) {
      picked.ball = { x: (picked.ball.x / scale + x0) / w, y: (picked.ball.y / scale + y0) / h };
    }
    if (o.log) console.info('[far] contact still', JSON.stringify({ ...picked, estimate: o.estimate, frames: scan.length, ballFrames: scan.filter((f) => f.ball).length, batFrames: scan.filter((f) => f.bat).length }));
    return picked;
  } catch (err) {
    return { time: o.estimate, kind: 'estimated', why: err instanceof Error ? err.message : 'error' };
  }
}
