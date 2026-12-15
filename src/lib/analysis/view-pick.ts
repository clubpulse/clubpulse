// Pure. Where the camera view comes from now that the player no longer picks it: the clip's own frames.
// The same frames always give the same answer. Scoring maths is untouched; this only decides which view is used.

import { detectView, type Landmark, type View } from './pose-metrics';

export type { View };
export type ViewSource = 'auto' | 'asked' | 'corrected';

/** Shoulder width / trunk length. At or above FRONT_RATIO is front-on, at or below SIDE_RATIO side-on; between them is too diagonal to say. */
export const VIEW_THRESHOLDS = { confidentFront: 1.45, confidentSide: 0.28, frontLeans: 1.15 } as const;

export type ViewChoice =
  | { kind: 'use'; view: View; source: ViewSource; ratio: number }
  | { kind: 'ask'; ratio: number }
  | { kind: 'unread' };

/**
 * `forced` is what the player answered or corrected. Without it: confident gives the detected view, not confident asks
 * (never a silent guess), and a clip with too few readable frames is left to the analysis to report.
 */
export function chooseView(frames: Landmark[][], w: number, h: number, forced?: { view: View; source: ViewSource } | null): ViewChoice {
  const d = detectView(frames, w, h);
  if (forced) return { kind: 'use', view: forced.view, source: forced.source, ratio: d.ratio };
  if (d.ratio === 0) return { kind: 'unread' };
  return d.confident ? { kind: 'use', view: d.view, source: 'auto', ratio: d.ratio } : { kind: 'ask', ratio: d.ratio };
}

export const otherView = (v: View): View => (v === 'side' ? 'front' : 'side');
export const viewLabel = (v: View) => (v === 'side' ? 'side-on' : 'front-on');
