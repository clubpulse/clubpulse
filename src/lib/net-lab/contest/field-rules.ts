// Pure. The rules a custom field must respect, and the moves the field editor makes. Same Field shape as the contest
// (ground frame of constants.ts: x off side positive, y towards the bowler), so nothing here is a second field model.

import { INNER_RING_RADIUS } from './constants';
import { FIELD_PRESETS, clampToGround, presetField, type FieldPreset } from './presets';
import type { Field } from './types';

/** Most fielders allowed on the leg side at the instant of the delivery (the keeper and bowler are not counted) */
export const MAX_LEG_SIDE = 5;
/** Powerplay: at most this many fielders outside the 30-yard ring */
export const POWERPLAY_MAX_OUTSIDE = 2;
export const OUTFIELDERS = 9;

/** The four one-tap presets of the editor, in the order shown */
export const EDITOR_PRESETS: readonly FieldPreset[] = FIELD_PRESETS;

type Hand = 'RHB' | 'LHB';
/** Leg side is x below zero in the ground frame. A fielder on the pitch line counts as off. */
export const isLegSide = (x: number): boolean => x < -0.5;

const outfielders = (field: Field) => field.fielders.filter((f) => f.role === 'fielder');

export function legSideCount(field: Field): number {
  return outfielders(field).filter((f) => isLegSide(f.x)).length;
}
export function outsideRingCount(field: Field, ring = INNER_RING_RADIUS): number {
  return outfielders(field).filter((f) => Math.hypot(f.x, f.y) > ring).length;
}

export type FieldCheck = { legSide: number; outside: number; count: number; issues: string[]; legal: boolean };

/** What is wrong with a field, in plain words. `powerplay` adds the 30-yard ring rule. */
export function checkField(field: Field, opts: { powerplay?: boolean; ring?: number } = {}): FieldCheck {
  const legSide = legSideCount(field);
  const outside = outsideRingCount(field, opts.ring);
  const count = outfielders(field).length;
  const issues: string[] = [];
  if (count !== OUTFIELDERS) issues.push(`A field has ${OUTFIELDERS} fielders besides the keeper and bowler.`);
  if (legSide > MAX_LEG_SIDE) issues.push(`No more than ${MAX_LEG_SIDE} on the leg side.`);
  if (opts.powerplay && outside > POWERPLAY_MAX_OUTSIDE) issues.push(`Powerplay: no more than ${POWERPLAY_MAX_OUTSIDE} outside the ring.`);
  return { legSide, outside, count, issues, legal: issues.length === 0 };
}

export type MoveResult = { field: Field; /** Why the move was refused, if it was */ blocked: string | null };

/**
 * Move one fielder. The keeper and bowler never move. The spot is kept on the ground and inside the rope.
 * A move that would put a sixth fielder on the leg side is refused and the field is returned unchanged.
 */
export function moveFielder(field: Field, id: string, x: number, y: number, boundary: number): MoveResult {
  const who = field.fielders.find((f) => f.id === id);
  if (!who || who.role !== 'fielder') return { field, blocked: null };
  const p = clampToGround(x, y, boundary - 1.5);
  const next: Field = { ...field, fielders: field.fielders.map((f) => (f.id === id ? { ...f, ...p } : f)) };
  if (isLegSide(p.x) && !isLegSide(who.x) && legSideCount(next) > MAX_LEG_SIDE) {
    return { field, blocked: `No more than ${MAX_LEG_SIDE} on the leg side.` };
  }
  return { field: next, blocked: null };
}

/** The editor draws the batter's view: a left-hander is the right-hander mirrored. These two convert a ground x to the screen and back. */
export const toScreenX = (x: number, hand: Hand): number => (hand === 'LHB' ? -x : x);
export const fromScreenX = toScreenX;

export const loadPreset = (preset: FieldPreset): Field => presetField(preset);
export const resetField = (baseline: Field): Field => ({ ...baseline, fielders: baseline.fielders.map((f) => ({ ...f })) });
