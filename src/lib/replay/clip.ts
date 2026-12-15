// Pure. Chooses the saved clip that is good enough to show in 3D, and says why no clip is when none is.

import { validKeypoints, type Keypoints } from '@/lib/analysis/keypoints';
import { worldHeight, type P3 } from './ground';
import type { Hand } from './figure';

export type ReplayClip = {
  keypoints: Keypoints;
  /** Real-world points in metres, one frame for each of the picture frames. */
  world: Keypoints;
  size: [number, number];
  hand: Hand;
  /** Seconds of the clip the frames cover, when the clip said. */
  span: [number, number] | null;
  /** When the clip was saved, as the database said. */
  at?: string;
};

/** What the page needs to draw the replay: real-world points, the hand, and the span. Small enough to send. */
export type ReplayData = Pick<ReplayClip, 'world' | 'hand' | 'span'> & { at: string };
export const replayData = (clip: ReplayClip): ReplayData => ({ world: clip.world, hand: clip.hand, span: clip.span, at: clip.at ?? '' });

export const EMPTY_TITLE = 'Film closer to see your 3D replay';
export const EMPTY_BODY = 'A 3D replay needs the whole player close in the picture, filmed close-range. Clips filmed from far away, or before this update, cannot be turned.';

const SPINE = [11, 12, 23, 24, 25, 26, 27, 28];
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const inside = (v: number) => v >= -0.02 && v <= 1.02;

/** Whether a saved analysis can be shown in 3D: real world points, close-range, and most of the body in the picture. */
export function replayClip(json: unknown): ReplayClip | null {
  if (!json || typeof json !== 'object') return null;
  const r = json as { keypoints?: unknown; world?: unknown; frameSize?: unknown; range?: unknown; hand?: unknown; clipSpan?: unknown };
  if (r.range === 'far') return null;
  const keypoints = validKeypoints(r.keypoints);
  const world = validKeypoints(r.world);
  if (!keypoints || !world || world.length !== keypoints.length) return null;
  const size = Array.isArray(r.frameSize) && r.frameSize.length === 2 && r.frameSize.every((n) => typeof n === 'number' && Number.isFinite(n) && n > 0) ? (r.frameSize as [number, number]) : null;
  if (!size) return null;

  // Close-range: the player's head-to-feet height fills a good share of the picture.
  const heights = keypoints.map((f) => Math.max(...[27, 28, 31, 32].map((i) => f[i][1])) - Math.min(f[0][1], f[7][1], f[8][1]));
  if (median(heights) < 0.4) return null;
  // Enough body: most frames have the shoulders, hips, knees and ankles inside the picture.
  const whole = keypoints.filter((f) => SPINE.every((i) => inside(f[i][0]) && inside(f[i][1]))).length;
  if (whole / keypoints.length < 0.7) return null;
  // Real depth: the world points give a person's height, not a flat or empty set.
  const heightsM = world.map((f) => worldHeight(f as P3[]));
  const h = median(heightsM);
  if (!(h >= 1.0 && h <= 2.3)) return null;

  const span = Array.isArray(r.clipSpan) && r.clipSpan.length === 2 && r.clipSpan.every((n) => typeof n === 'number' && Number.isFinite(n)) && (r.clipSpan[1] as number) > (r.clipSpan[0] as number)
    ? ([r.clipSpan[0], r.clipSpan[1]] as [number, number]) : null;
  return { keypoints, world, size, hand: r.hand === 'left' ? 'left' : 'right', span };
}

/** The latest saved analysis (newest first) that is good enough for 3D, or null. */
export function pickReplayClip(rows: Array<{ result_json?: unknown; created_at?: string } | null | undefined>): ReplayClip | null {
  for (const row of rows) {
    const clip = replayClip(row?.result_json);
    if (clip) return { ...clip, at: row?.created_at };
  }
  return null;
}
