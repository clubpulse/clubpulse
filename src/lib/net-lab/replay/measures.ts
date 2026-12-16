// The three numbers at impact: front knee angle, head over the ball, stride length against height.
// Each one has its own gate. A number is shown only when the gate passes; otherwise the screen shows "Not measurable from this angle".
// A forward view of a batter hides the angle at the knee and the length of the stride, so those two need the side-on view.
import { L, angleAt, type Landmark } from '@/lib/analysis/pose-metrics';
import { NOT_MEASURABLE, BALL_GATE, jointOk, nearestPose } from './confidence';
import type { BallSample, Pt, PoseSample, ReplayView } from './types';
import type { Hand } from '../model';

export type Measure =
  | { key: string; label: string; ok: true; value: string; detail?: string; yes?: boolean }
  | { key: string; label: string; ok: false; value: string };

export type ViewRead = { view: ReplayView; confident: boolean } | null;

const bad = (key: string, label: string): Measure => ({ key, label, ok: false, value: NOT_MEASURABLE });
const sideOn = (v: ViewRead): boolean => !!v && v.view === 'side' && v.confident;

/** The leg nearer the bowler: a right-hander's front leg is the left one. */
const frontIds = (hand: Hand) => (hand === 'RHB' ? { hip: L.lHip, knee: L.lKnee, ankle: L.lAnkle } : { hip: L.rHip, knee: L.rKnee, ankle: L.rAnkle });

/** In pixels, so the angle is true on a wide frame. */
const px = (lm: Landmark[], i: number, w: number, h: number): Pt => ({ x: lm[i].x * w, y: lm[i].y * h });

/** Whole body height in pixels, nose to the lower ankle. Used as the ruler for the head and stride numbers. */
export function bodyHeightPx(lm: Landmark[], w: number, h: number): number | null {
  if (!jointOk(lm, 0, L.lAnkle, L.rAnkle)) return null;
  const nose = px(lm, 0, w, h);
  const ankleY = Math.max(lm[L.lAnkle].y, lm[L.rAnkle].y) * h;
  const height = (ankleY - nose.y) / 0.92;
  return height > 0.2 * h ? height : null;
}

export function frontKnee(pose: PoseSample[], impactT: number | null, hand: Hand, view: ViewRead, w: number, h: number): Measure {
  const key = 'knee', label = 'Front knee';
  if (impactT == null || !sideOn(view)) return bad(key, label);
  const p = nearestPose(pose, impactT);
  const ids = frontIds(hand);
  if (!p || !jointOk(p.lm, ids.hip, ids.knee, ids.ankle)) return bad(key, label);
  const leg = Math.hypot(p.lm[ids.hip].x * w - p.lm[ids.ankle].x * w, p.lm[ids.hip].y * h - p.lm[ids.ankle].y * h);
  if (leg < 0.1 * h) return bad(key, label);
  const deg = angleAt(px(p.lm, ids.hip, w, h), px(p.lm, ids.knee, w, h), px(p.lm, ids.ankle, w, h));
  return { key, label, ok: true, value: `${Math.round(deg)} deg`, detail: deg >= 150 ? 'Leg braced' : deg >= 120 ? 'Soft knee' : 'Deep bend' };
}

/** How far the head is from the ball's line at impact, as a share of body height. Inside `YES_SHARE` counts as over the ball. */
export const YES_SHARE = 0.06;

export function headOverBall(pose: PoseSample[], ball: BallSample[], impactT: number | null, view: ViewRead, w: number, h: number): Measure {
  const key = 'head', label = 'Head over the ball';
  if (impactT == null || !sideOn(view)) return bad(key, label);
  const p = nearestPose(pose, impactT);
  const b = ball.reduce<BallSample | null>((best, s) => (!best || Math.abs(s.t - impactT) < Math.abs(best.t - impactT) ? s : best), null);
  if (!p || !b || Math.abs(b.t - impactT) > 0.08 || b.conf < BALL_GATE) return bad(key, label);
  const height = bodyHeightPx(p.lm, w, h);
  if (!height) return bad(key, label);
  const dx = (p.lm[0].x - b.x) * w;
  const share = Math.abs(dx) / height;
  const yes = share <= YES_SHARE;
  return { key, label, ok: true, yes, value: yes ? 'Yes' : 'No', detail: `${Math.round(share * 100)}% of your height ${dx > 0 ? 'ahead of' : 'behind'} the ball` };
}

/** Stride length against height: the widest the feet are apart in the second before impact. */
export function strideLength(pose: PoseSample[], impactT: number | null, view: ViewRead, w: number, h: number): Measure {
  const key = 'stride', label = 'Stride length';
  if (impactT == null || !sideOn(view)) return bad(key, label);
  const near = pose.filter((p) => p.t <= impactT && impactT - p.t <= 1 && jointOk(p.lm, 0, L.lAnkle, L.rAnkle));
  if (near.length < 4) return bad(key, label);
  let widest = 0;
  const heights: number[] = [];
  for (const p of near) {
    widest = Math.max(widest, Math.abs(p.lm[L.lAnkle].x - p.lm[L.rAnkle].x) * w);
    const bh = bodyHeightPx(p.lm, w, h);
    if (bh) heights.push(bh);
  }
  if (heights.length < 4) return bad(key, label);
  heights.sort((a, b) => a - b);
  const ratio = widest / heights[heights.length >> 1];
  if (!(ratio > 0.05 && ratio < 1.2)) return bad(key, label);
  return { key, label, ok: true, value: `${ratio.toFixed(2)} x height`, detail: ratio >= 0.55 ? 'Long stride' : ratio >= 0.35 ? 'Normal stride' : 'Short stride' };
}

export function impactMeasures(a: { pose: PoseSample[]; ball: BallSample[]; impactT: number | null; view: ViewRead; hand: Hand; w: number; h: number }): Measure[] {
  return [
    frontKnee(a.pose, a.impactT, a.hand, a.view, a.w, a.h),
    headOverBall(a.pose, a.ball, a.impactT, a.view, a.w, a.h),
    strideLength(a.pose, a.impactT, a.view, a.w, a.h),
  ];
}
