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
  headDrift: 'How far the head moves between the front foot landing and the bat meeting the ball. A still head helps you judge the line and the length.',
  headOverFrontKnee: 'How far the head is from the front knee, along the ground, at contact. A head over the knee is a balanced base for the shot.',
  batFrontKnee: 'How bent the front knee is at contact. A bent knee lowers you into the shot; a straight leg blocks the swing.',
  batBackKnee: 'How bent the back knee is at contact. It shows how much weight and height you keep behind the shot.',
  battingStride: 'The gap between the feet once the front foot lands. A long stride gets you to the ball but can stop you playing late.',
  hipOpenness: 'How far the hips have turned towards the bowler at contact. 0 degrees is side-on; larger means more open.',
  shoulderOpenness: 'How far the shoulders have turned towards the bowler at contact. 0 degrees is side-on; larger means more open.',
  backliftHeight: 'How high the bat is lifted at the top of the backlift, as its angle above the horizontal. A bat pointing down is a negative angle.',
  backliftDirection: 'Which way the bat points at the top of the backlift, compared with the line of the pitch. 0 degrees points straight back towards the keeper.',
  batPathAngle: 'The direction the bat travels at contact, along the ground, compared with the line of the pitch. Near 0 is straight; large angles are across the line.',
  attackAngle: 'Whether the bat is travelling downwards or upwards at contact. A negative angle is coming down onto the ball. It is read at the moment the ball is met, found from the path of the ball.',
  batFaceTilt: 'How far the face of the blade is turned from square to the swing at contact: open one way, closed the other. It is read from the two edges of the blade, so it needs the blade side-on to the camera lens (film from behind).',
  batSpeed: 'How fast the middle of the blade is moving at contact. It is the speed of the bat, not of the ball after contact.',
  triggerTiming: 'When the front foot lifts, compared with the bowler letting go of the ball. Negative means you moved before release.',
  weightTransfer: 'How far your body weight has moved towards the front foot between your stance and contact, as a share of the gap between your feet.',
  shotClass: 'The kind of shot, from how fast the bat is moving and which way: drive, pull, cut or defence.',
};

function digits(unit: string, halfWidth: number): number {
  if (unit === '°' || unit === 'kph' || unit === 'pp' || unit === 'frames') return halfWidth < 1 ? 1 : 0;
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
  const u = m.valueUnit === 'm' ? ' m' : m.valueUnit === 'kph' ? ' kph' : m.valueUnit === 'pp' ? ' pp' : m.valueUnit === 'frames' ? ' frames' : m.valueUnit;
  // The shot type is a word, not a number: it is shown as one when the gate allows, and as two when the call is close.
  if (id === 'shotClass') {
    const word = (m.detail ?? '').replace(/^./, (c) => c.toUpperCase());
    return m.tier === 'value'
      ? { label: t.label, headline: word, badge: 'confident', badgeText: 'Within target', reason: null, meaning }
      : { label: t.label, headline: word, badge: 'range', badgeText: 'Range only', reason: m.reason, meaning };
  }
  const d = digits(m.valueUnit, m.halfWidth);
  if (m.tier === 'value') {
    return { label: t.label, headline: `${fmt(m.value, d)}${u} ± ${fmt(m.halfWidth, d)}${u}`, badge: 'confident', badgeText: 'Within target', reason: null, meaning };
  }
  const lo = m.value - m.halfWidth, hi = m.value + m.halfWidth;
  return { label: t.label, headline: `${fmt(lo, d)} to ${fmt(hi, d)}${u}`, badge: 'range', badgeText: 'Range only', reason: m.reason, meaning };
}
