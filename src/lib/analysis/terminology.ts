// Plain words for what the analysis actually measures. No scoring, thresholds or models live here.
// Saved analyses keep the label they were written with, so older rows are mapped to the current wording on display.

/** Metric keys whose wording was corrected in Phase 4.1. Key to the label to show, whatever label was saved. */
const DISPLAY_LABELS: Record<string, string> = {
  armStraightness: 'Bowling elbow angle',
};

export function displayMetricLabel(key: string | null | undefined, savedLabel: string | null | undefined): string {
  if (key && DISPLAY_LABELS[key]) return DISPLAY_LABELS[key];
  return savedLabel ?? '';
}

/** What the technique assessment is, and is not. Short enough to sit beside the number. */
export const TECHNIQUE_ASSESSMENT_NAME = 'Technique assessment';
export const TECHNIQUE_ASSESSMENT_NOTE = 'The average of several body-position checks, each compared with a target range for that movement. The ranges are coaching rules of thumb, read from one camera angle, not a measured standard. It needs at least three clear readings.';
