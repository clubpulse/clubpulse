// PHASE 2 SEAM, not built yet. A later "cut-out batter" layer: SAM 2 (Apache 2.0) cuts the real batter out of this ball's clip,
// and the cut-out is stood on the 3D pitch. Nothing calls this today. It exists so that work adds a provider and a layer, and
// changes no existing file: the player already takes `layers`, and the pitch panel already takes `billboards`.
import type { PoseSample, Pt } from './types';

/** Models that may be used. Anything else (AGPL YOLO, SMPL) is refused by this type. */
export type AllowedLicence = 'Apache-2.0' | 'MIT' | 'BSD-3-Clause';

export type CutOutHint = { box: { x0: number; y0: number; x1: number; y1: number }; points: Pt[] };

/** One cut-out frame: an alpha mask at a size, plus where it sits in the video picture. */
export type CutOutFrame = { t: number; width: number; height: number; alpha: Uint8Array; box: CutOutHint['box'] };

export interface CutOutProvider {
  id: string;
  licence: AllowedLicence;
  /** Cuts the batter out of one frame. Returns null when it cannot, never a guess. */
  segment(frame: ImageBitmap, hint: CutOutHint): Promise<CutOutFrame | null>;
}

/** A flat card of the real batter, placed on the pitch panel at a ground position and facing the camera. */
export type PitchBillboard = { t: number; x: number; z: number; heightM: number; frame: CutOutFrame };

/** A drawing layer the player runs on top of the video. The three overlays are layers; the cut-out becomes a fourth. */
export type ReplayLayer = {
  key: string;
  draw(ctx: CanvasRenderingContext2D, state: { t: number; rect: { x: number; y: number; w: number; h: number }; pose: PoseSample[] }): void;
};

/** The box a pose gives for the batter, the starting hint for a segmenter. */
export function hintFromPose(p: PoseSample | null, margin = 0.04): CutOutHint | null {
  if (!p) return null;
  const pts = p.lm.filter((l) => (l.visibility ?? 0) >= 0.5);
  if (pts.length < 8) return null;
  const xs = pts.map((l) => l.x), ys = pts.map((l) => l.y);
  return {
    box: { x0: Math.max(0, Math.min(...xs) - margin), y0: Math.max(0, Math.min(...ys) - margin), x1: Math.min(1, Math.max(...xs) + margin), y1: Math.min(1, Math.max(...ys) + margin) },
    points: pts.slice(0, 33).map((l) => ({ x: l.x, y: l.y })),
  };
}
