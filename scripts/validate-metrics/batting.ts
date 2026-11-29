import type { Calibration } from '../../src/lib/accuracy/calibration';
import type { Condition, Row } from './lib';

/** Batting synthetic cases arrive with the batting measurement code. */
export function runBattingCase(_c: Condition, _calibration?: Calibration): Row[] {
  return [];
}
