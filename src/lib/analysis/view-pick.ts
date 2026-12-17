// Pure. Where the camera view comes from now that the player no longer picks it: the clip's own frames.
// The same frames always give the same answer. Scoring maths is untouched; this only decides which view is used.

import { VIEW_CALIBRATION, detectView, type Landmark, type View, type ViewTiming } from './pose-metrics';

export type { View };
export type ViewSource = 'auto' | 'asked' | 'corrected';

/** Every threshold lives in VIEW_CALIBRATION (pose-metrics). Face and feet must agree for a confident answer. */
export const VIEW_THRESHOLDS = VIEW_CALIBRATION;

export type ViewChoice =
  | { kind: 'use'; view: View; source: ViewSource; ratio: number }
  | { kind: 'unread' };

/**
 * `forced` is what the player corrected. Without it the detected view is always used, so an upload never stops to ask.
 * The result card keeps a one-tap "Not right?" to flip it. A clip with too few readable frames is left to the analysis to report.
 */
export function chooseView(frames: Landmark[][], w: number, h: number, forced?: { view: View; source: ViewSource } | null, timing?: ViewTiming, far = false): ViewChoice {
  const d = detectView(frames, w, h, timing, far);
  if (forced) return { kind: 'use', view: forced.view, source: forced.source, ratio: d.ratio };
  if (d.ratio === 0) return { kind: 'unread' };
  return { kind: 'use', view: d.view, source: 'auto', ratio: d.ratio };
}

export const otherView = (v: View): View => (v === 'side' ? 'front' : 'side');
export const viewLabel = (v: View) => (v === 'side' ? 'side-on' : 'front-on');
