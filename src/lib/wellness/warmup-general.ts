// General warm-up and cool-down lines only. Derived from the sessions already in the Fitness content
// (src/content/v1/wellness.json); nothing here is new and no programme is written. It leaves out every set, rep,
// distance, rest time, load and coaching note, and the session titles, so it cannot be read as a training plan.
//
// Status: NOT reviewed by a qualified youth strength and conditioning professional. Until that review is recorded,
// the strength and speed sessions stay closed under 14 (see eligibility.ts) and only these lines are offered.
import { W } from './v1';

export type GeneralWarmup = { warmups: string[]; cooldowns: string[] };

const unique = (xs: string[]): string[] => Array.from(new Set(xs.map((x) => x.trim()).filter(Boolean)));

export function generalWarmup(): GeneralWarmup {
  const sessions = W.fitness.sessions;
  return { warmups: unique(sessions.map((s) => s.warmup)), cooldowns: unique(sessions.map((s) => s.cooldown)) };
}
