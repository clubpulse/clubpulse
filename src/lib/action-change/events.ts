import type { Hand, KeyFrames, PoseFrame } from './types';

/** Pose landmark indices (33-point layout). */
export const LM = { lShoulder: 11, rShoulder: 12, lWrist: 15, rWrist: 16, lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28, lHeel: 29, rHeel: 30, lToe: 31, rToe: 32 } as const;

export type Side = {
  /** Bowling side: the arm that bowls. */
  wrist: number; shoulder: number;
  /** The leg on the other side from the bowling arm leads, and is the front leg. */
  frontHip: number; frontKnee: number; frontAnkle: number;
  backAnkle: number;
};

export function sideFor(hand: Hand): Side {
  return hand === 'right'
    ? { wrist: LM.rWrist, shoulder: LM.rShoulder, frontHip: LM.lHip, frontKnee: LM.lKnee, frontAnkle: LM.lAnkle, backAnkle: LM.rAnkle }
    : { wrist: LM.lWrist, shoulder: LM.lShoulder, frontHip: LM.rHip, frontKnee: LM.rKnee, frontAnkle: LM.rAnkle, backAnkle: LM.lAnkle };
}

/** A foot counts as on the ground when its ankle is within this many metres of the lower ankle. */
const GROUND_TOLERANCE = 0.05;
const LANDING_TOLERANCE = 0.03;

export type EventResult = { ok: true; keyFrames: KeyFrames } | { ok: false; reason: string };

/**
 * Finds release, front-foot contact and back-foot contact from the skeleton.
 *
 * Release is the highest point of the bowling wrist. Front-foot contact is where the front foot
 * last lands and stays down until release. Back-foot contact is where the back foot lands in the
 * single-support moment just before that. These are estimates from the skeleton, not measured contacts.
 */
export function detectKeyFrames(frames: PoseFrame[], hand: Hand, fps: number): EventResult {
  const n = frames.length;
  const side = sideFor(hand);
  const wristY = frames.map((f) => f[side.wrist]?.[1] ?? Number.NEGATIVE_INFINITY);
  const smooth = wristY.map((_, i) => {
    const a = wristY[Math.max(0, i - 1)];
    const b = wristY[i];
    const c = wristY[Math.min(n - 1, i + 1)];
    return (a + b + c) / 3;
  });

  let release = -1;
  for (let i = Math.floor(n * 0.15); i < n - 1; i++) if (release < 0 || smooth[i] > smooth[release]) release = i;
  if (release < 3) return { ok: false, reason: 'The bowling arm release could not be found.' };

  const frontY = frames.map((f) => f[side.frontAnkle]?.[1] ?? Number.POSITIVE_INFINITY);
  const backY = frames.map((f) => f[side.backAnkle]?.[1] ?? Number.POSITIVE_INFINITY);
  const frontDown: boolean[] = [];
  const backDown: boolean[] = [];
  for (let i = 0; i < n; i++) {
    const lowest = Math.min(frontY[i], backY[i]);
    frontDown.push(frontY[i] <= lowest + GROUND_TOLERANCE);
    backDown.push(backY[i] <= lowest + GROUND_TOLERANCE);
  }

  // Front-foot contact: start of the run of front-foot-down frames that reaches release.
  let anchor = -1;
  for (let d = 0; d <= 3 && anchor < 0; d++) if (release - d >= 0 && frontDown[release - d]) anchor = release - d;
  let front: number;
  if (anchor >= 0) {
    front = anchor;
    while (front > 0) {
      if (frontDown[front - 1]) front--;
      else if (front > 1 && frontDown[front - 2]) front -= 2;
      else break;
    }
  } else {
    front = Math.max(0, release - Math.round(0.5 * fps));
    for (let i = front; i <= release; i++) if (frontY[i] < frontY[front]) front = i;
  }
  const gap = (release - front) / fps;
  if (gap < 0.02 || gap > 0.6) return { ok: false, reason: 'The front foot landing could not be found.' };

  // Back-foot contact: the last single-support frame on the back foot before front-foot contact.
  const reach = Math.round(0.4 * fps);
  let last = -1;
  for (let i = front - 1; i >= Math.max(0, front - reach); i--) {
    if (backDown[i] && !frontDown[i]) { last = i; break; }
  }
  if (last < 0) return { ok: false, reason: 'The back foot landing could not be found.' };
  let back = last;
  while (back > 0) {
    if (backDown[back - 1] && !frontDown[back - 1]) back--;
    else if (back > 1 && backDown[back - 2] && !frontDown[back - 2]) back -= 2;
    else break;
  }
  // The back foot may have been the lower one while still in the air. Landing is where the back ankle
  // first gets within a few centimetres of its lowest point in this stretch.
  let lowest = Number.POSITIVE_INFINITY;
  for (let i = back; i <= last; i++) lowest = Math.min(lowest, backY[i]);
  while (back < last && backY[back] > lowest + LANDING_TOLERANCE) back++;
  return { ok: true, keyFrames: { backFootContact: back, frontFootContact: front, release } };
}
