import type { Measure } from './measure';
import { ACCURACY_TARGETS, type AccuracyId } from './targets';

export type Badge = 'confident' | 'range' | 'withheld';

export type Readout = {
  label: string;
  /** What to show as the number: "142° ± 3°", "135° to 150°", or null when nothing is shown. */
  headline: string | null;
  badge: Badge;
  badgeText: string;
  /** Why it is a range or left out. Null when a single value is shown. */
  reason: string | null;
  /** What the number means for the player, in plain English. */
  meaning: string;
};

/** Plain-English "what this means" for each measure. Plain statements, not advice or a diagnosis. */
export const MEANING: Partial<Record<AccuracyId, string>> = {
  frontKneeAtFootContact: 'How bent the front knee is as the front foot lands. A straighter knee at landing gives a firmer base to bowl over.',
  frontKneeAtRelease: 'How bent the front knee is at release. A braced, straighter front leg is linked with a stronger delivery.',
  trunkSideBendAtRelease: 'How far the body leans sideways at release. A big lean away from the bowling arm is worth checking with a coach.',
  hipShoulderSeparation: 'How far the shoulders are turned against the hips as the back foot lands. More twist stores more energy; too much is a strain to watch.',
  counterRotation: 'How far the shoulders wind back after the back foot lands. Above about 30 degrees is worth checking with a coach.',
  releaseHeight: 'How high the ball is let go above the ground. Higher release gives more bounce and steeper angle.',
  runUpArmWidth: 'How far the arms swing from the body in the run-up. Wide arms can pull the approach off line.',
  strideLength: 'The gap between the feet when the front foot lands. A long stride can be strong or can overreach; compare with your own baseline.',
  approachSpeed: 'How fast you run in. It sets the energy you carry into the delivery.',
  releaseSpeed: 'Estimated speed of the ball as it leaves the hand. Not yet checked against a radar gun.',
};

function digits(unit: string, halfWidth: number): number {
  if (unit === '°' || unit === 'kph') return halfWidth < 1 ? 1 : 0;
  if (unit === 'cm') return halfWidth < 1 ? 1 : 0;
  return halfWidth < 0.1 ? 2 : 1; // metres
}

const fmt = (v: number, d: number) => v.toFixed(d).replace(/^-0(\.0+)?$/, '0$1');

/**
 * Turns a measurement into what the screen shows. The number is shown on its own only when the predicted error is within
 * the target. Past the target it is a range with the reason, and past three times the target nothing is shown. The raw
 * measured value is never read here, so it cannot leak onto the screen.
 */
export function describe(id: AccuracyId, m: Measure | undefined): Readout {
  const t = ACCURACY_TARGETS[id];
  const meaning = MEANING[id] ?? '';
  if (!m || m.tier === 'withheld' || m.value === null) {
    return { label: t.label, headline: null, badge: 'withheld', badgeText: 'Not shown', reason: m?.reason ?? 'This could not be measured from the clip.', meaning };
  }
  const u = m.valueUnit === 'm' ? ' m' : m.valueUnit === 'kph' ? ' kph' : m.valueUnit;
  const d = digits(m.valueUnit, m.halfWidth);
  if (m.tier === 'value') {
    return { label: t.label, headline: `${fmt(m.value, d)}${u} ± ${fmt(m.halfWidth, d)}${u}`, badge: 'confident', badgeText: 'Within target', reason: null, meaning };
  }
  const lo = m.value - m.halfWidth, hi = m.value + m.halfWidth;
  return { label: t.label, headline: `${fmt(lo, d)} to ${fmt(hi, d)}${u}`, badge: 'range', badgeText: 'Range only', reason: m.reason, meaning };
}
