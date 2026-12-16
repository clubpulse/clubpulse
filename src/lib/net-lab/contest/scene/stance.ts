// Pure. Where the batter stands and what the pad, body and bat occupy, so the ball can be stopped by them. Ground frame (x off side, y towards the
// bowler, z up). A right-hander faces the off side with the left shoulder to the bowler; a left-hander is the same stance mirrored, and is handled by
// the scene (which flips the world), so this file only knows the one frame.
import { PAD_FRONT_OFFSET_M, POPPING_CREASE_Y_BATTER, STUMPS_Y_BATTER } from '../constants';
import type { BatterPose } from '../types';
import type { Capsule, P3 } from './ballpath';

/** Shoulder width between the feet, along the pitch */
export const STANCE_WIDTH_M = 0.42;
/** The front foot's far edge sits just behind the popping crease: the foot is about 0.1 m wide across the line */
export const FRONT_FOOT_Y = POPPING_CREASE_Y_BATTER - 0.06;
/** The pad's half thickness: its front face is this far in front of the keypoint line, the same number the impact distance uses */
export const PAD_R = PAD_FRONT_OFFSET_M;
export const PAD_TOP_Z = 0.6;
export const BODY_R = 0.12;
export const FALLBACK_X = -0.22;

export type Play = 'forward-defence' | 'front-pad' | 'back-pad';
export type Stance = {
  /** Where the feet are at the start, and where they are when the ball hits the pad */
  start: { front: { x: number; y: number }; back: { x: number; y: number } };
  end: { front: { x: number; y: number }; back: { x: number; y: number } };
  play: Play;
  /** True when pose placed the feet; false when the stance at the crease is used */
  fromPose: boolean;
};

/** From the tracked pose (ankles projected onto the pitch) when it is there, else the stance at the crease. The pad is put where the ball met it. */
export function stanceFor(pose: BatterPose | undefined, impact: P3 | null): Stance {
  const ankle = pose?.frontAnkle ?? null;
  const x = impact ? impact.x : ankle ? ankle.x : FALLBACK_X;
  const startFront = { x, y: FRONT_FOOT_Y }, startBack = { x, y: FRONT_FOOT_Y - STANCE_WIDTH_M };
  // The front pad's axis is this far behind the ball when it hits: the front face of the pad is where the ball stopped
  const padY = impact ? impact.y - PAD_R : ankle ? ankle.y : FRONT_FOOT_Y;
  const forward = padY > FRONT_FOOT_Y + 0.12, back = padY < FRONT_FOOT_Y - 0.12;
  const endFront = { x, y: padY };
  const endBack = { x, y: Math.max(STUMPS_Y_BATTER + 0.35, padY - STANCE_WIDTH_M * (forward ? 1.15 : 1)) };
  const fromPose = !!(pose && ankle);
  // With pose the batter is shown stepping forward or back with the pad up; without it, a plain forward defence with the bat behind the pad
  return { start: { front: startFront, back: startBack }, end: { front: endFront, back: endBack }, play: !fromPose ? 'forward-defence' : forward ? 'front-pad' : back ? 'back-pad' : 'forward-defence', fromPose };
}

/** What the batter occupies when the ball arrives: front pad, back pad, the thighs and torso above them. The bat is not here: it is kept clear of the line on a pad ball. */
export function collidersFor(s: Stance): Capsule[] {
  const f = s.end.front, b = s.end.back;
  const cap = (p: { x: number; y: number }, z0: number, z1: number, r: number): Capsule => ({ a: { x: p.x, y: p.y, z: z0 }, b: { x: p.x, y: p.y, z: z1 }, r });
  return [cap(f, 0.07, PAD_TOP_Z, PAD_R), cap(f, PAD_TOP_Z, 1.0, PAD_R), cap(b, 0.07, PAD_TOP_Z, PAD_R), cap(b, PAD_TOP_Z, 1.0, PAD_R), cap({ x: (f.x + b.x) / 2, y: (f.y + b.y) / 2 }, 1.0, 1.5, BODY_R + 0.04)];
}
