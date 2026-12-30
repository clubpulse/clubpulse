// Which Academy lesson matches a low technique mark.
// This file has no lesson text and no quiz answers, so a browser component can use it.

import type { Mode } from '@/lib/analysis/pose-metrics';

const BATTING: Record<string, string> = {
  headStability: 'skills-grip-stance',
  headLevel: 'skills-grip-stance',
  eyesOnBall: 'skills-grip-stance',
  headOverKnee: 'skills-grip-stance',
  headOverFront: 'skills-grip-stance',
  shoulderLevel: 'skills-grip-stance',
  balance: 'skills-grip-stance',
  frontElbow: 'skills-front-foot-drive',
  backElbow: 'skills-front-foot-drive',
  batSwingPlane: 'skills-front-foot-drive',
  wristCock: 'skills-front-foot-drive',
  kneeFlex: 'skills-front-foot-drive',
  weightTransfer: 'skills-front-foot-drive',
  hipRotation: 'skills-front-foot-drive',
};

const BOWLING: Record<string, string> = {
  frontKnee: 'skills-bowling-action',
  armStraightness: 'skills-bowling-action',
  armUpright: 'skills-bowling-action',
  trunkTilt: 'skills-bowling-action',
  armHeight: 'skills-bowling-action',
  sideBend: 'skills-bowling-action',
  frontFootLine: 'skills-bowling-action',
  frontArm: 'skills-bowling-action',
  headStability: 'skills-bowling-action',
  headLevel: 'skills-line-length',
  frontElbow: 'skills-line-length',
};

export function lessonIdForMark(metricKey: string, mode: Mode): string {
  const map = mode === 'bowling' ? BOWLING : BATTING;
  return map[metricKey] ?? (mode === 'bowling' ? 'skills-bowling-action' : 'skills-grip-stance');
}
