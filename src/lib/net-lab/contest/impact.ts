// Pure. Where the ball met the pad, measured along the pitch from the batter's stumps. Placed from the batter's front ankle and knee in pose;
// with no pose the pad is taken to be at the popping crease and the confidence is lowered.

import { IMPACT_FALLBACK_FACTOR, IMPACT_FALLBACK_M, IMPACT_MAX_M, IMPACT_MIN_M, IMPACT_POSE_FACTOR_MIN, PAD_ANKLE_HEIGHT_M, PAD_FRONT_OFFSET_M, PAD_KNEE_HEIGHT_M, STUMPS_Y_BATTER } from './constants';
import type { BatterPose } from './types';

export type ImpactEstimate = { distanceM: number; heightM: number; source: 'pose' | 'crease'; /** Multiplies the call's confidence */ factor: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round3 = (v: number) => Math.round(v * 1000) / 1000;

export function estimateImpact(pose: BatterPose | undefined, impactHeightM: number): ImpactEstimate {
  const ankle = pose?.frontAnkle ?? null, knee = pose?.frontKnee ?? null;
  const height = clamp(impactHeightM, 0, 3);
  if (!pose || (!ankle && !knee)) return { distanceM: IMPACT_FALLBACK_M, heightM: height, source: 'crease', factor: IMPACT_FALLBACK_FACTOR };
  // The shin runs from ankle to knee: the measured impact height says where on it the ball landed.
  let y: number;
  if (ankle && knee) {
    const t = clamp((height - PAD_ANKLE_HEIGHT_M) / (PAD_KNEE_HEIGHT_M - PAD_ANKLE_HEIGHT_M), 0, 1);
    y = ankle.y + (knee.y - ankle.y) * t;
  } else y = (ankle ?? knee)!.y;
  const distanceM = clamp(y - STUMPS_Y_BATTER + PAD_FRONT_OFFSET_M, IMPACT_MIN_M, IMPACT_MAX_M);
  const conf = clamp(pose.confidence, 0, 1);
  return { distanceM: round3(distanceM), heightM: height, source: 'pose', factor: IMPACT_POSE_FACTOR_MIN + (1 - IMPACT_POSE_FACTOR_MIN) * conf };
}

/** "1.4 m from the stumps" with the height: "Impact 1.4 m out, 42 cm high". */
export function impactLabel(i: { distanceM: number; heightM: number } | null | undefined): string | null {
  if (!i) return null;
  return `${i.distanceM.toFixed(1)} m from the stumps, ${Math.round(i.heightM * 100)} cm high`;
}
