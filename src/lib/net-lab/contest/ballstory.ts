// The tracker hookup: accept the Net Lab ball story JSON (release, pace, line, length, bounce point, position at the batter,
// front foot, shot) and turn it into the engine's BallInput. Anything missing stays null, so the call says what it still needs.
// Numbers are range checked, unknown fields are dropped, and nothing here reads or stores video.

import { z } from 'zod';
import type { BallInput } from './types';
import { parseBodyMotion, parseKeyPose, type BallMotion } from './bodyspec';

const num = (min: number, max: number) => z.number().finite().min(min).max(max);
const point2 = z.object({ x: num(-60, 60), y: num(-60, 60) });
const unit = num(0, 1);

const deliverySchema = z.object({
  paceMs: num(0, 60).nullable().default(null),
  bounce: point2.nullable().default(null),
  atBatter: z.object({ x: num(-10, 10), z: num(-1, 6) }).nullable().default(null),
  projected: z.object({ x: num(-10, 10), z: num(-1, 6) }).nullable().default(null),
  confidence: unit.default(0),
});

const footSchema = z.object({ rearEdgeY: num(-15, 15), confidence: unit, frame: z.number().int().min(0).max(1_000_000).optional() });

const shotSchema = z.object({
  offered: z.boolean(),
  contact: z.enum(['none', 'bat', 'edge', 'pad']),
  exit: z.object({ speed: num(0, 60), dirDeg: num(-180, 180), launchDeg: num(-30, 90), confidence: unit, contactHeight: num(0, 3).optional() }).nullable().optional(),
  impact: z.object({ x: num(-3, 3), z: num(-1, 3), confidence: unit }).nullable().optional(),
});

const batterSchema = z.object({
  frontAnkle: point2.nullable().default(null),
  frontKnee: point2.nullable().default(null),
  confidence: unit.default(0),
});

export const ballStorySchema = z.object({
  fps: num(1, 1000).optional(),
  delivery: deliverySchema.nullable().default(null),
  foot: footSchema.nullable().default(null),
  shot: shotSchema.nullable().default(null),
  stumpsDisturbed: z.boolean().nullable().optional(),
  batter: batterSchema.nullable().optional(),
});

export type BallStory = z.infer<typeof ballStorySchema>;

/** Returns the input for the engine, or null when the body is not a ball story. */
export function parseBallStory(body: unknown): { input: BallInput; fps: number | null; motion: BallMotion } | null {
  const parsed = ballStorySchema.safeParse(body);
  if (!parsed.success) return null;
  const { delivery, foot, shot, stumpsDisturbed, fps, batter } = parsed.data;
  // this ball's own motion, when the tracker sent it. It only ever reaches the screen for people on the allow-list (the session page decides), and it is never stored.
  const raw = body as { body?: unknown; keys?: unknown };
  return { input: { delivery, foot: foot ?? null, shot: shot ?? null, stumpsDisturbed, batter: batter ?? null }, fps: fps ?? null, motion: { body: parseBodyMotion(raw.body), keys: parseKeyPose(raw.keys) } };
}
