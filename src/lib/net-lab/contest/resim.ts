// Pure. Play a shot already tracked against a different field: the same decide() the contest uses, nothing copied.
// Deterministic: the same input and field always give the same call.

import { decide } from './engine';
import type { BallCall, BallInput, Field, Format, Outcome } from './types';

export type ResimWord = 'Dot' | '1' | '2' | '3' | '4' | '6' | 'Wicket' | 'Wide' | 'No-ball';

const WICKETS = new Set<Outcome>(['bowled', 'caught', 'lbw']);

/** The result as a short word: Dot, 1, 2, 3, 4, 6 or Wicket (and Wide or No-ball when the delivery itself decided it). */
export function outcomeWord(outcome: Outcome): ResimWord {
  if (WICKETS.has(outcome)) return 'Wicket';
  if (outcome === 'dot') return 'Dot';
  if (outcome === 'wide') return 'Wide';
  if (outcome === 'no-ball') return 'No-ball';
  return outcome as '1' | '2' | '3' | '4' | '6';
}

/** Who stopped or caught it, by name. Null for a boundary, a ball nobody touched, or a call with no shot. */
export function stoppedBy(call: Pick<BallCall, 'endedAt'>, field: Field): { name: string; how: 'caught' | 'stopped' } | null {
  const end = call.endedAt;
  if (!end?.fielderId) return null;
  const f = field.fielders.find((x) => x.id === end.fielderId);
  if (!f) return null;
  const name = f.role === 'keeper' ? 'the keeper' : f.role === 'bowler' ? 'the bowler' : (f.label ?? 'a fielder');
  return { name, how: end.kind === 'caught' ? 'caught' : 'stopped' };
}

export type Resim = {
  call: BallCall & { outcome: Outcome };
  word: ResimWord;
  by: ReturnType<typeof stoppedBy>;
};

/** Re-run one ball against `field`. Null when the delivery could not be called (something it needs was not read). */
export function resimulate(input: BallInput, field: Field, format: Partial<Format> = {}): Resim | null {
  const call = decide(input, field, format);
  if (call.outcome == null) return null;
  const typed = call as BallCall & { outcome: Outcome };
  return { call: typed, word: outcomeWord(typed.outcome), by: stoppedBy(typed, field) };
}

/** One line: "Caught: taken by mid-on." / "Four: along the ground to the rope." */
export function resimLine(r: Resim): string {
  if (r.by && r.call.outcome === 'caught') return `Caught by ${r.by.name}.`;
  if (r.by) return `${r.call.reason} Stopped by ${r.by.name}.`;
  return r.call.reason;
}
