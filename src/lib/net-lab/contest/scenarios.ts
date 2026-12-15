// Worked examples, one per outcome, each with the field it is played against. They feed the flag-only manual entry panel
// (so the flow can be tried with no tracker) and the screenshots. Same inputs as the engine tests.

import { POPPING_CREASE_Y_BOWLER } from './constants';
import { presetField } from './presets';
import type { BallInput, Delivery, Field, Fielder, Format, Outcome } from './types';

const behind = presetField('balanced').fielders.filter((f) => f.role !== 'fielder');
const at = (id: string, label: string, dist: number, deg: number): Fielder => ({
  id, label, role: 'fielder', x: dist * Math.sin((deg * Math.PI) / 180), y: dist * Math.cos((deg * Math.PI) / 180),
});
/** A scenario field: the named fielders plus the keeper and the bowler, and the rest of the nine spread out of the way. */
const spread = (...named: Fielder[]): Field => {
  const filler: Fielder[] = [
    at('f-sq-leg', 'square leg', 24, -100), at('f-point', 'point', 24, 100), at('f-slip', 'slip', 16, 165), at('f-gully', 'gully', 16, 130),
    at('f-third', 'third man', 55, 150), at('f-fine', 'fine leg', 55, -150), at('f-leg-slip', 'leg slip', 14, -165), at('f-short-third', 'short third', 30, 125),
  ];

  const room = 9 - named.length;
  return { name: 'Example', fielders: [...named, ...filler.slice(0, room), ...behind] };
};

const delivery: Delivery = { paceMs: 36, bounce: { x: 0.1, y: -4 }, atBatter: { x: 0.2, z: 0.8 }, projected: { x: 0.6, z: 0.5 }, confidence: 0.95 };
const legal = { rearEdgeY: POPPING_CREASE_Y_BOWLER + 0.12, confidence: 0.95, frame: 38 };
const over = { rearEdgeY: POPPING_CREASE_Y_BOWLER - 0.15, confidence: 0.95, frame: 41 };
const hit = (speed: number, dirDeg: number, launchDeg: number, contact: 'bat' | 'edge' = 'bat') =>
  ({ offered: true, contact, exit: { speed, dirDeg, launchDeg, confidence: 0.9 } }) as const;
const input = (over_: Partial<BallInput> = {}): BallInput => ({ delivery, foot: legal, shot: { offered: false, contact: 'none' }, ...over_ });

export type Scenario = { id: string; label: string; expect: Outcome; field: Field; input: BallInput; /** Ground and rules the example needs, when they are not the defaults */ format?: Partial<Format> };

const wideLeg: Delivery = { ...delivery, atBatter: { x: -0.95, z: 0.9 }, projected: { x: -0.95, z: 0.9 } };
const gate: Delivery = { ...delivery, bounce: { x: 0.02, y: -4 }, projected: { x: 0.02, z: 0.4 } };
// Pitched in line, hit on the pad in line, and going on to hit the stumps
const lbwBall: Delivery = { ...delivery, bounce: { x: 0.02, y: -3 }, projected: { x: 0.04, z: 0.45 }, atBatter: { x: 0.03, z: 0.5 } };

export const SCENARIOS: Scenario[] = [
  { id: 'dot-left', label: 'Left alone', expect: 'dot', field: spread(at('long-on', 'long on', 60, -20)), input: input() },
  { id: 'no-ball', label: 'No-ball', expect: 'no-ball', field: spread(at('long-on', 'long on', 60, -20)), input: input({ foot: over }) },
  { id: 'no-ball-4', label: 'No-ball + 4', expect: 'no-ball', field: spread(at('long-on', 'long on', 60, -20), at('deep-cover', 'deep cover', 60, 60)), input: input({ foot: over, shot: hit(32, 36, 3) }) },
  { id: 'wide-leg', label: 'Wide down leg', expect: 'wide', field: spread(at('long-on', 'long on', 60, -20)), input: input({ delivery: wideLeg }) },
  { id: 'single', label: 'One to the deep', expect: '1', field: spread(at('deep-mid', 'deep midwicket', 55, -60), at('deep-cover', 'deep cover', 55, 55)), input: input({ shot: hit(20, 40, 3) }) },
  { id: 'two', label: 'Two to the deep', expect: '2', field: spread(at('deep-mid', 'deep midwicket', 55, -60), at('deep-cover', 'deep cover', 55, 55)), input: input({ shot: hit(25, -30, 3) }) },
  { id: 'three', label: 'Three on a big ground', expect: '3', field: spread(at('deep-cover', 'deep cover', 55, 55)), input: input({ shot: hit(21, -30, 3) }), format: { boundaryRadius: 75 } },
  { id: 'four', label: 'Four through the gap', expect: '4', field: spread(at('long-on', 'long on', 60, -20), at('deep-cover', 'deep cover', 60, 60)), input: input({ shot: hit(32, 36, 3) }) },
  { id: 'six', label: 'Six over long-on', expect: '6', field: spread(at('long-on', 'long on', 62, -20)), input: input({ shot: hit(38, -18, 30) }) },
  { id: 'bowled', label: 'Bowled through the gate', expect: 'bowled', field: spread(at('long-on', 'long on', 60, -20)), input: input({ delivery: gate, stumpsDisturbed: true }) },
  { id: 'caught', label: 'Caught at mid-on', expect: 'caught', field: spread(at('mid-on', 'mid-on', 30, -20)), input: input({ shot: hit(26, -20, 28) }) },
  { id: 'caught-keeper', label: 'Top edge, keeper', expect: 'caught', field: spread(at('fine-leg', 'fine leg', 35, -160)), input: input({ shot: hit(15, 170, 60, 'edge') }) },
  { id: 'lbw', label: 'LBW', expect: 'lbw', field: spread(at('long-on', 'long on', 60, -20)), input: input({ delivery: lbwBall, shot: { offered: false, contact: 'pad', impact: { x: 0.03, z: 0.5, confidence: 0.9 } } }) },
];
