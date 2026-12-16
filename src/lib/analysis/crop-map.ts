/**
 * Cropping the batter out of the frame for the pose model, and putting the result back.
 * Crops are smoothed over time so the picture the model sees does not jump, padded so the bat and
 * follow-through stay inside, and kept inside the frame. Landmarks come back as full-frame normalised
 * coordinates (0..1 of the displayed video) so everything downstream keeps working unchanged.
 * All sizes are in pixels of the DISPLAYED frame: for a portrait phone clip that is the rotated size.
 */

import type { Box } from '@/lib/analysis/player-track';
import type { Landmark } from '@/lib/analysis/pose-metrics';

export type Frame = { width: number; height: number };

export type CropOptions = {
  /** Extra room around the body, as a share of the body box (0.3 = 30% each side) */
  pad?: number;
  /** Extra room on the bat side, as a share of the body width */
  batSide?: number;
  /** Which way the bat points in the picture: -1 left, 1 right, 0 none */
  batDirection?: -1 | 0 | 1;
  /** 0..1 smoothing of centre and size between frames; higher follows the player faster */
  follow?: number;
  /** Width over height the pose model likes. The crop is widened or heightened to this. */
  aspect?: number;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Turns a body box into the padded crop wanted around it, before smoothing */
export function wantedCrop(body: Box, frame: Frame, options: CropOptions = {}): Box {
  const pad = options.pad ?? 0.3;
  const aspect = options.aspect ?? 3 / 4;
  const extra = (options.batSide ?? 0.25) * body.w;
  let left = body.x - body.w * pad - (options.batDirection === -1 ? extra : 0);
  let right = body.x + body.w + body.w * pad + (options.batDirection === 1 ? extra : 0);
  const top = body.y - body.h * pad * 0.5;
  const bottom = body.y + body.h + body.h * pad * 0.5;
  let w = right - left;
  const h = bottom - top;
  // Widen or heighten to the model's aspect, round the same centre
  const cx = (left + right) / 2, cy = (top + bottom) / 2;
  let ch = h;
  if (w / h < aspect) w = h * aspect;
  else ch = w / aspect;
  left = cx - w / 2; right = cx + w / 2;
  return fit({ x: left, y: cy - ch / 2, w, h: ch }, frame);
}

/** Keeps a crop inside the frame, shifting it first and shrinking only if it is larger than the frame */
export function fit(box: Box, frame: Frame): Box {
  const w = Math.min(box.w, frame.width), h = Math.min(box.h, frame.height);
  return { x: clamp(box.x, 0, frame.width - w), y: clamp(box.y, 0, frame.height - h), w, h };
}

/**
 * One crop per frame from the batter's boxes, smoothed in time. The size changes slowly
 * (a quarter of the follow rate) so the model does not see the player swell and shrink.
 */
export function smoothCrops(bodies: (Box | null)[], frame: Frame, options: CropOptions = {}, resetAt?: boolean[]): (Box | null)[] {
  const follow = options.follow ?? 0.35;
  let state: { cx: number; cy: number; w: number; h: number } | null = null;
  return bodies.map((body, i) => {
    if (!body) return state ? fit({ x: state.cx - state.w / 2, y: state.cy - state.h / 2, w: state.w, h: state.h }, frame) : null;
    const want = wantedCrop(body, frame, options);
    const wc = { cx: want.x + want.w / 2, cy: want.y + want.h / 2, w: want.w, h: want.h };
    // Where resetAt is true (a pan or a zoom) the crop jumps straight to the wanted one instead of following slowly
    if (!state || resetAt?.[i]) state = wc;
    else {
      const slow = follow / 4;
      state = {
        cx: state.cx + (wc.cx - state.cx) * follow,
        cy: state.cy + (wc.cy - state.cy) * follow,
        w: state.w + (wc.w - state.w) * slow,
        h: state.h + (wc.h - state.h) * slow,
      };
    }
    return fit({ x: state.cx - state.w / 2, y: state.cy - state.h / 2, w: state.w, h: state.h }, frame);
  });
}

/** The size to draw a crop at so the player is about `target` pixels tall, never smaller than the crop itself */
export function upscaleSize(crop: Box, body: Box, target = 640): { width: number; height: number; scale: number } {
  const scale = Math.max(1, target / Math.max(body.h, 1));
  return { width: Math.round(crop.w * scale), height: Math.round(crop.h * scale), scale };
}

/** Landmarks found in the crop (normalised to the crop) back to normalised full-frame coordinates */
export function toFrame(lm: Landmark[], crop: Box, frame: Frame): Landmark[] {
  return lm.map((p) => ({
    ...p,
    x: (crop.x + p.x * crop.w) / frame.width,
    y: (crop.y + p.y * crop.h) / frame.height,
    // z is scaled with the crop width, as the model measures depth in the same units as x
    z: p.z === undefined ? undefined : p.z * (crop.w / frame.width),
  }));
}

/** Full-frame normalised landmarks to a crop's own normalised coordinates (the inverse of toFrame) */
export function toCrop(lm: Landmark[], crop: Box, frame: Frame): Landmark[] {
  return lm.map((p) => ({
    ...p,
    x: (p.x * frame.width - crop.x) / crop.w,
    y: (p.y * frame.height - crop.y) / crop.h,
    z: p.z === undefined ? undefined : p.z / (crop.w / frame.width),
  }));
}

/** The pixel box of a pose in the displayed frame, from its visible landmarks. Null when too few are visible. */
export function poseBox(lm: Landmark[], frame: Frame, minVisibility = 0.5): Box | null {
  const pts = lm.filter((p) => (p.visibility ?? 1) >= minVisibility);
  if (pts.length < 6) return null;
  const xs = pts.map((p) => p.x * frame.width), ys = pts.map((p) => p.y * frame.height);
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Core joints (shoulders, hips, wrists, knees) a pose can be judged by when too few joints are clear for poseBox */
const CORE = [11, 12, 15, 16, 23, 24, 25, 26];
/** True when at least `min` core joints are confidently visible */
export function coreVisible(lm: Landmark[], min = 3, minVisibility = 0.5): boolean {
  return CORE.filter((j) => (lm[j]?.visibility ?? 0) >= minVisibility).length >= min;
}

const TORSO = [11, 12, 23, 24];
const LOWER = [25, 26, 27, 28];
const count = (lm: Landmark[], joints: number[], min: number) => joints.filter((j) => (lm[j]?.visibility ?? 0) >= min).length;

/**
 * A whole person was read, not a face or a head and shoulders: three of the shoulders and hips, and either two of the knees and ankles or six core
 * joints in all. Faint joints still count (0.3 is where the joint filter's held joints sit). A poster face has a few clear joints and none of
 * these, so it can never hold the lock on a batter.
 */
export function usablePose(lm: Landmark[]): boolean {
  return count(lm, TORSO, 0.3) >= 3 && (count(lm, LOWER, 0.3) >= 2 || coreVisible(lm, 6, 0.3));
}
