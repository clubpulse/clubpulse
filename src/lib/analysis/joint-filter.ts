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
  const limit = (o.jump ?? 0.15) * body;
  const held = o.heldVisibility ?? 0.3;
  const joints = frames[0].length;
  const out = frames.map((lm) => lm.map((p) => ({ ...p })));

  // 1. Hold a joint that jumps
  if (limit > 0) {
    for (let j = 0; j < joints; j++) {
      let last: Landmark | null = null;
      for (let i = 0; i < out.length; i++) {
        const p = out[i][j];
        if (!p) continue;
        if (last && Math.hypot((p.x - last.x) * o.width, (p.y - last.y) * o.height) > limit) {
          out[i][j] = { ...p, x: last.x, y: last.y, z: last.z, visibility: Math.min(p.visibility ?? 1, held) };
        } else last = out[i][j];
      }
    }
  }

  // 2. One Euro on each axis of each joint
  const dt = 1 / o.fps;
  for (let j = 0; j < joints; j++) {
    for (const axis of ['x', 'y'] as const) {
      const smooth = oneEuro(out.map((lm) => lm[j][axis]), dt);
      for (let i = 0; i < out.length; i++) out[i][j][axis] = smooth[i];
    }
  }
  return out;
}
