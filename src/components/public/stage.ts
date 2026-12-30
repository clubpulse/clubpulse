'use client';

import { createContext, useContext } from 'react';

/** The width to height ratio of the shared media stage inside a ScrollStory. Null outside a story, where media keeps its own proportions. */
export const STAGE_RATIO = 1.6;
export const StageContext = createContext<number | null>(null);
export const useStageRatio = () => useContext(StageContext);

/**
 * Fits a crop region (x, y, w, h as fractions of the source) into a frame of the given ratio without ever cutting the region.
 * A region wider than the frame keeps its width and sits at the top, with the surface behind it filling the rest.
 * A narrower region is widened with the real screen beside it.
 */
export function fitCrop(crop: [number, number, number, number], src: [number, number], frame: number): [number, number, number, number] {
  const [x, y, w, h] = crop;
  const r = (w * src[0]) / (h * src[1]);
  if (r >= frame) return crop;
  const w2 = Math.min((h * src[1] * frame) / src[0], 1);
  const x2 = Math.min(Math.max(x - (w2 - w) / 2, 0), 1 - w2);
  return [x2, y, w2, h];
}
