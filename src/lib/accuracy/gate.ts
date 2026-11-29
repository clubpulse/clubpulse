import { ACCURACY_TARGETS, WITHHOLD_MULTIPLE, type AccuracyId } from './targets';

/** value: one number. range: a range and the reason. withheld: nothing is shown. */
export type Tier = 'value' | 'range' | 'withheld';

/** What most limits a metric's accuracy on this clip. */
export type ErrorSource = 'view' | 'framerate' | 'scale' | 'hidden' | 'jitter' | 'blur' | 'ball';

export const SOURCE_REASONS: Record<ErrorSource, string> = {
  view: 'The camera angle hides this measure. Film from the side-on or behind view marked in the guide.',
  framerate: 'The frame rate is too low to catch this moment. Film at 60 frames per second or more.',
  scale: 'The scale is the limit here. Keep both sets of stumps in frame and the camera still so they can set it.',
  hidden: 'The model could not see parts of the body at this moment.',
  jitter: 'The pose model was unsteady on this clip. Better light and a steadier phone help.',
  blur: 'Motion blur at this moment. A faster shutter or more light helps.',
  ball: 'Without the ball tracked, the moment the bat meets it can only be found from the bat, to about a frame. Film in bright light with the ball in view through the hit.',
};

export type GateResult = { tier: Tier; reason: string | null };

/** Applies the hard gate. `error` and the target are in the same unit, error being the calibrated 90% half-width. */
export function gate(id: AccuracyId, error: number, source: ErrorSource): GateResult {
  const target = ACCURACY_TARGETS[id].target;
  if (target === null || !Number.isFinite(error)) return { tier: 'withheld', reason: 'This measure is not worked out yet.' };
  if (error <= target) return { tier: 'value', reason: null };
  if (error <= WITHHOLD_MULTIPLE * target) return { tier: 'range', reason: SOURCE_REASONS[source] };
  return { tier: 'withheld', reason: SOURCE_REASONS[source] };
}
