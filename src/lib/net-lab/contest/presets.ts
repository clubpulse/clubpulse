// Field presets. Nine fielders, the keeper and the bowler, in the ground frame of constants.ts
// (x off side positive, y towards the bowler). Distances are from the middle of the pitch.

import { KEEPER_DEPTH, STUMPS_Y_BATTER, STUMPS_Y_BOWLER } from './constants';
import type { Field, Fielder } from './types';

/** A point at a distance and an angle: 0 degrees straight down the ground (towards the bowler), positive towards the off side. */
const at = (id: string, label: string, dist: number, deg: number): Fielder => {
  const d = (deg * Math.PI) / 180;
  return { id, role: 'fielder', label, x: dist * Math.sin(d), y: dist * Math.cos(d) };
};

const keeper: Fielder = { id: 'wk', role: 'keeper', label: 'Keeper', x: 0, y: STUMPS_Y_BATTER - KEEPER_DEPTH };
const bowler: Fielder = { id: 'bowler', role: 'bowler', label: 'Bowler', x: 0, y: STUMPS_Y_BOWLER + 2 };

export const FIELD_PRESETS = ['attacking', 'balanced', 'defensive', 't20-death'] as const;
export type FieldPreset = (typeof FIELD_PRESETS)[number];
export const PRESET_LABEL: Record<FieldPreset, string> = { attacking: 'Attacking', balanced: 'Balanced', defensive: 'Defensive', 't20-death': 'T20 death' };

/** Names on the custom-field editor: the same four fields, called what players call them */
export const EDITOR_PRESET_LABEL: Record<FieldPreset, string> = { attacking: 'Attacking', balanced: 'Powerplay', defensive: 'Defensive', 't20-death': 'Death' };

// Angles are measured from the straight-down-the-ground line; the keeper's end is behind the bat, so "slip" is about 180 - 20.
export const presetField = (preset: FieldPreset): Field => {
  const f: Record<FieldPreset, Fielder[]> = {
    attacking: [
      at('slip1', 'Slip', 13, 162), at('slip2', 'Second slip', 14, 150), at('gully', 'Gully', 15, 125), at('point', 'Point', 18, 90),
      at('cover', 'Cover', 24, 55), at('midoff', 'Mid-off', 22, 22), at('midon', 'Mid-on', 22, -22), at('midwicket', 'Mid-wicket', 22, -65), at('shortleg', 'Short leg', 9, -80),
    ],
    balanced: [
      at('slip1', 'Slip', 13, 160), at('point', 'Point', 24, 90), at('cover', 'Cover', 32, 52), at('midoff', 'Mid-off', 36, 20), at('midon', 'Mid-on', 36, -20),
      at('midwicket', 'Mid-wicket', 32, -60), at('square', 'Square leg', 26, -92), at('finelegS', 'Fine leg', 52, -150), at('thirdman', 'Third man', 52, 150),
    ],
    defensive: [
      at('point', 'Point', 40, 90), at('cover', 'Deep cover', 56, 50), at('longoff', 'Long-off', 60, 18), at('longon', 'Long-on', 60, -18),
      at('midwicket', 'Deep mid-wicket', 56, -55), at('square', 'Deep square', 52, -95), at('finelegS', 'Fine leg', 52, -150), at('thirdman', 'Third man', 52, 150), at('cow', 'Cow corner', 58, -40),
    ],
    't20-death': [
      at('longoff', 'Long-off', 62, 20), at('longon', 'Long-on', 62, -20), at('deepcover', 'Deep cover', 58, 55), at('deepmid', 'Deep mid-wicket', 58, -55),
      at('deepsq', 'Deep square', 56, -95), at('thirdman', 'Third man', 56, 150), at('finelegS', 'Fine leg', 56, -150), at('point', 'Point', 30, 90), at('midon', 'Mid-on', 28, -25),
    ],
  };
  return { name: PRESET_LABEL[preset], fielders: [...f[preset], keeper, bowler] };
};

export const FIELD_SIZE = 11;
/** Keeps a fielder on the ground and inside the rope. */
export const clampToGround = (x: number, y: number, radius: number): { x: number; y: number } => {
  const d = Math.hypot(x, y);
  return d <= radius ? { x, y } : { x: (x / d) * radius, y: (y / d) * radius };
};
