// Plain game-outcome lines for report measures. Pure. Never invents a reading.

export function statusOf(score: number | null | undefined, excused?: boolean, confidence?: string | null): 'Measured' | 'Low confidence' | 'Not counted' {
  if (excused || score == null) return 'Not counted';
  if (confidence === 'low') return 'Low confidence';
  return 'Measured';
}

export function scoreText(score: number | null | undefined, excused?: boolean): string {
  if (excused || score == null) return 'n/c';
  return String(Math.round(score));
}

export function gameOutcome(key: string, label: string): string {
  const map: Record<string, string> = {
    headLevel: 'Level eyes in the stance help you judge line and length.',
    eyesOnBall: 'Watching the ball onto the bat helps you time the shot.',
    headStability: 'A still head helps you meet the ball cleanly.',
    headOverKnee: 'Head over the front knee helps keep the ball down.',
    headOverFront: 'Head over the foot that carries your weight keeps the shot in line.',
    shoulderLevel: 'Level shoulders help you control where the ball goes.',
    balance: 'A balanced base keeps the head and bat on line.',
    batSwingPlane: 'A straight bat gives more margin for error.',
    frontElbow: 'A high front elbow keeps the bat face straight.',
    kneeFlex: 'Soft knees let you move to the ball.',
    frontKnee: 'A firm front knee helps send pace into the ball.',
    armStraightness: 'A straight bowling arm keeps the action legal and repeatable.',
    headLevelRelease: 'A level head at release helps the ball go where you look.',
  };
  return map[key] ?? `${label} changes how reliably you play the next ball.`;
}

export function whatThisMeans(mark: number | null, average: number | null): string {
  if (mark == null) return 'This Mark could not be read.';
  if (mark >= 85) return 'This is in the on-target band, 85 and above.';
  if (average != null && mark > average) return `This is above your own average of ${Math.round(average)}.`;
  if (average != null && mark < average) return `This is below your own average of ${Math.round(average)}.`;
  if (average != null) return `This is level with your own average of ${Math.round(average)}.`;
  return 'No earlier Mark is saved to compare with.';
}

export function drillAction(fix: string | null, drill: string | null): string {
  if (drill) return drill;
  if (fix) return `Next session: ${fix} Do it slowly five times, then film one ball and check that point.`;
  return 'Next session: film three balls of the same kind and check the one focus.';
}

const TRUNK_KEYS = new Set(['headStability', 'balance', 'headOverKnee', 'headOverFront', 'headOverBack', 'frontFootLine', 'frontArm']);

export function unitOf(key?: string | null, unit?: string | null): string {
  const u = (unit ?? '').trim().replace(String.fromCharCode(176), 'deg');
  if (u === 'deg' || u === 'km/h') return u;
  if (u) return u;
  if (key && TRUNK_KEYS.has(key)) return 'trunk lengths';
  return '';
}

export function readingText(value: number | null | undefined, unit?: string | null, key?: string | null): string {
  if (value == null || !Number.isFinite(value)) return 'n/c';
  const u = unitOf(key, unit);
  if (u === 'deg') return `${Math.round(value)} deg`;
  if (u) return `${Number.isInteger(value) ? String(value) : value.toFixed(2)} ${u}`;
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

export function targetText(ideal: [number, number] | null | undefined, unit?: string | null, key?: string | null): string {
  if (!ideal) return 'Target: on-target band 85 and above.';
  const u = unitOf(key, unit);
  if (u === 'deg') return `Target ${ideal[0]} to ${ideal[1]} deg.`;
  const suffix = u ? ` ${u}` : '';
  if (ideal[0] === 0) return `Target under ${ideal[1]}${suffix}.`;
  return `Target ${ideal[0]} to ${ideal[1]}${suffix}.`;
}
