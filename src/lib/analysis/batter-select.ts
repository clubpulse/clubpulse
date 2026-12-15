/**
 * Picks the batter from the people tracked in a clip. It looks at each person's whole track, not one frame:
 * the batter stands at the far (crease) end, stays nearly still before the stroke, and does not cross the
 * picture. The bowler runs through, and a bystander sits large at the edge. Returns the winner and how far
 * ahead of the runner-up it is, so the page only asks the player to tap when that margin is small.
 */

import { centre, type Track } from '@/lib/analysis/player-track';

export type Frame = { width: number; height: number };
export type BatterChoice = {
  id: number | null;
  /** 0..1: the winner's lead over the second track. Under SURE_MARGIN the player is asked to confirm. */
  margin: number;
  scores: { id: number; score: number }[];
};

export const SURE_MARGIN = 0.15;
/** A track must be seen this many times to count */
const MIN_SEEN = 5;
/**
 * Hard guard against still, far-away "people" such as a poster on the back wall (far and still alone picked a
 * printed poster in IMG_1010): the median box must be at least this many times taller than wide. Measured on the
 * two clips: poster 1.96, batters 2.33 and 2.66. Shape change cannot be the guard: the poster's was 0.48 and the
 * IMG_1002 batter's 0.36, so no threshold separates them. It is a small soft bonus in the score instead.
 */
export const MIN_BODY_RATIO = 2.2;
/** Weight of the soft shape-change term, and the change at which it is fully earned */
export const SHAPE_CHANGE_WEIGHT = 0.1;
export const SHAPE_CHANGE_FULL = 0.3;

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

type Features = { id: number; still: number; far: number; across: number; edge: number; size: number; bodyShaped: boolean; change: number };

const median = (v: number[]) => { const a = [...v].sort((x, y) => x - y); return a[Math.floor(a.length / 2)]; };
const quantile = (v: number[], q: number) => { const a = [...v].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; };

function features(track: Track, frame: Frame): Features | null {
  const seen = track.points.filter((p) => p.seen);
  if (seen.length < MIN_SEEN) return null;
  const t0 = seen[0].t;
  // Typical height of the box, in the share of the frame
  const heights = seen.map((p) => p.box.h / frame.height).sort((a, b) => a - b);
  const size = heights[Math.floor(heights.length / 2)];

  // Stillness over the first second: how far the box centre wanders, in body heights
  const early = seen.filter((p) => p.t - t0 <= 1);
  const cs = early.map((p) => centre(p.box));
  const meanH = early.reduce((s, p) => s + p.box.h, 0) / Math.max(early.length, 1);
  const wander = cs.length > 1
    ? Math.max(Math.max(...cs.map((c) => c.x)) - Math.min(...cs.map((c) => c.x)), Math.max(...cs.map((c) => c.y)) - Math.min(...cs.map((c) => c.y))) / Math.max(meanH, 1)
    : 1;
  const still = clamp01(1 - wander / 0.6);

  // Far end: feet high in the frame means far from the camera. 0 = bottom of the picture, 1 = top.
  const feet = seen.map((p) => (p.box.y + p.box.h) / frame.height).sort((a, b) => a - b);
  const feetY = feet[Math.floor(feet.length / 2)];
  const far = clamp01(1 - feetY);

  // Crossing the picture: total sideways travel over the whole track, in frame widths
  const xs = seen.map((p) => centre(p.box).x / frame.width);
  const across = clamp01((Math.max(...xs) - Math.min(...xs)) / 0.4);

  // Sitting on a side edge of the picture
  const edgeDist = Math.min(...seen.map((p) => Math.min(p.box.x, frame.width - (p.box.x + p.box.w)))) / frame.width;
  const edge = clamp01(1 - edgeDist / 0.05);

  // Full-body shape (hard guard) and shape change during the stroke (soft term)
  const ratio = median(seen.map((p) => p.box.h / Math.max(p.box.w, 1)));
  const spread = (v: number[]) => (quantile(v, 0.9) - quantile(v, 0.1)) / Math.max(median(v), 1);
  const change = Math.max(spread(seen.map((p) => p.box.w)), spread(seen.map((p) => p.box.h)));
  const bodyShaped = ratio >= MIN_BODY_RATIO;
  return { id: track.id, still, far, across, edge, size, bodyShaped, change };
}

export function chooseBatter(tracks: Track[], frame: Frame): BatterChoice {
  // Tracks that are not body-shaped (posters, signs) are never the batter
  const feats = tracks.map((t) => features(t, frame)).filter((f): f is Features => f !== null && f.bodyShaped);
  if (feats.length === 0) return { id: null, margin: 0, scores: [] };
  const biggest = Math.max(...feats.map((f) => f.size));
  const scores = feats.map((f) => {
    // Much larger than the others is a person in the foreground, not the batter
    const oversize = feats.length > 1 && biggest > 0 ? clamp01((f.size / biggest - 0.8) / 0.2) * (f.size > 0.3 ? 1 : 0.5) : 0;
    const score = 0.4 * f.still + 0.3 * f.far - 0.4 * f.across - 0.2 * f.edge - 0.25 * oversize + SHAPE_CHANGE_WEIGHT * clamp01(f.change / SHAPE_CHANGE_FULL) + 0.2;
    return { id: f.id, score };
  }).sort((a, b) => b.score - a.score);
  const margin = scores.length > 1 ? clamp01(scores[0].score - scores[1].score) : 1;
  return { id: scores[0].id, margin, scores };
}
