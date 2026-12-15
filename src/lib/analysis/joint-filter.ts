/**
 * Steadies the keypoints of a clip. A joint that jumps further than a share of body height between two frames
 * is held at its last position and marked low confidence (it is not guessed), then every joint is passed
 * through the One Euro filter the accuracy layer already has. Distances are measured in pixels of the
 * displayed frame, so a portrait clip is not judged in different units on each axis.
 */

import { oneEuro } from '@/lib/accuracy/filters';
import type { Landmark } from '@/lib/analysis/pose-metrics';

export type JointFilterOptions = {
  fps: number;
  width: number;
  height: number;
  /** A one-frame move above this share of body height is a jump (default 15%) */
  jump?: number;
  /** Visibility given to a held joint, so the gate can flag it */
  heldVisibility?: number;
  /** The batter's height in pixels for each frame (their box). The jump limit follows it, so a zoom does not freeze the clip. */
  bodyHeights?: number[];
  /** Time of each kept frame in seconds. A gap of more than 2 steps starts a new segment: the filter and the hold anchor restart. */
  times?: number[];
  /** A held joint is re-anchored to its new position after this many frames in a row (default 3) */
  maxHold?: number;
};

/** Median vertical extent of the visible landmarks, in pixels */
function bodyHeightPx(frames: Landmark[][], height: number): number {
  const spans = frames.map((lm) => {
    const ys = lm.filter((p) => (p.visibility ?? 1) >= 0.5).map((p) => p.y * height);
    return ys.length >= 6 ? Math.max(...ys) - Math.min(...ys) : 0;
  }).filter((v) => v > 0).sort((a, b) => a - b);
  return spans.length ? spans[Math.floor(spans.length / 2)] : 0;
}

export function filterJoints(frames: Landmark[][], o: JointFilterOptions): Landmark[][] {
  if (frames.length < 3) return frames;
  const body = bodyHeightPx(frames, o.height);
  // The limit for each frame comes from that frame's own batter box when given, else the clip's median body height
  const limitAt = (i: number) => {
    const px = o.bodyHeights?.[i];
    return (o.jump ?? 0.15) * (px && px > 0 ? px : body);
  };
  const held = o.heldVisibility ?? 0.3;
  const maxHold = o.maxHold ?? 3;
  const joints = frames[0].length;
  const out = frames.map((lm) => lm.map((p) => ({ ...p })));

  // Frames that are not neighbours (a stretch where no pose was read) must not be smoothed or compared as if they were
  const step = 1 / o.fps;
  const starts: number[] = [0];
  if (o.times && o.times.length === frames.length) {
    for (let i = 1; i < frames.length; i++) if (o.times[i] - o.times[i - 1] > 2 * step + 1e-9) starts.push(i);
  }
  const segments = starts.map((from, k) => [from, k + 1 < starts.length ? starts[k + 1] : frames.length] as const);

  // 1. Hold a joint that jumps, for at most maxHold frames. A jump that lasts longer is a real move (a zoom, a
  // new position), so the joint is re-anchored there instead of being frozen for the rest of the clip.
  for (const [from, to] of segments) {
    for (let j = 0; j < joints; j++) {
      let last: Landmark | null = null;
      let run = 0;
      for (let i = from; i < to; i++) {
        const p = out[i][j];
        if (!p) continue;
        const limit = limitAt(i);
        if (limit > 0 && last && run < maxHold && Math.hypot((p.x - last.x) * o.width, (p.y - last.y) * o.height) > limit) {
          out[i][j] = { ...p, x: last.x, y: last.y, z: last.z, visibility: Math.min(p.visibility ?? 1, held) };
          run += 1;
        } else { last = out[i][j]; run = 0; }
      }
    }
  }

  // 2. One Euro on each axis of each joint, restarted in every segment so it does not glide across a gap
  for (const [from, to] of segments) {
    if (to - from < 1) continue;
    for (let j = 0; j < joints; j++) {
      for (const axis of ['x', 'y'] as const) {
        const smooth = oneEuro(out.slice(from, to).map((lm) => lm[j][axis]), step);
        for (let i = from; i < to; i++) out[i][j][axis] = smooth[i - from];
      }
    }
  }
  return out;
}
