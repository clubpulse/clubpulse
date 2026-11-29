import type { BowlerClass, Gauss, Prior } from './types';

/** One earlier delivery on this pitch in this match, as measured (never as the truth): what the ball did, and how well it was measured. */
export type ProfileObservation = {
  bowlerClass: BowlerClass;
  e: Gauss;
  rz: Gauss;
  k: Gauss;
  postFrames: number;
  toPad: number;
};

export type ProfileState = { observations: ProfileObservation[] };

export const emptyProfile = (): ProfileState => ({ observations: [] });

/** A delivery only teaches the profile when its own post-bounce data was good: enough frames and room between the bounce and the pad. */
export const PROFILE_MIN_FRAMES = 4;
export const PROFILE_MIN_TO_PAD = 2;
/** Prior strength: how many deliveries' worth the pitch-type prior counts for against the match's own. */
export const KAPPA = 4;
export const NU = 6;
/** Fewest of one bowler class' deliveries before the match profile is used for that class. */
export const PROFILE_MIN_N = 3;

export function addToProfile(p: ProfileState, o: ProfileObservation): ProfileState {
  if (o.postFrames < PROFILE_MIN_FRAMES || o.toPad < PROFILE_MIN_TO_PAD) return p;
  return { observations: [...p.observations, o] };
}

export function profileCount(p: ProfileState, cls: BowlerClass): number {
  return p.observations.filter((o) => o.bowlerClass === cls).length;
}

/**
 * The prior for the next delivery, from the match's earlier deliveries on top of a pitch-type prior (normal with unknown mean and variance:
 * the pitch-type prior counts for KAPPA deliveries on the mean and NU on the spread). The mean and variance of the match's own deliveries
 * have their measuring noise taken out before they are used. Returns the base prior unchanged below PROFILE_MIN_N deliveries.
 */
export function profilePrior(p: ProfileState, cls: BowlerClass, base: Prior): { prior: Prior; n: number } {
  const mine = p.observations.filter((o) => o.bowlerClass === cls);
  const n = mine.length;
  if (n < PROFILE_MIN_N) return { prior: base, n };
  const out = {} as Prior;
  for (const key of ['e', 'rz', 'k'] as const) {
    const xs = mine.map((o) => o[key].m);
    const mean = xs.reduce((a, b) => a + b, 0) / n;
    const s2raw = xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1);
    const meas = mine.reduce((a, o) => a + o[key].v, 0) / n;
    const s2 = Math.max(s2raw - meas, 0.3 * s2raw, 1e-8);
    const m = (KAPPA * base[key].m + n * mean) / (KAPPA + n);
    const v = ((NU * base[key].v + (n - 1) * s2 + ((KAPPA * n) / (KAPPA + n)) * (mean - base[key].m) ** 2) / (NU + n)) * (1 + 1 / (KAPPA + n));
    out[key] = { m, v };
  }
  return { prior: out, n };
}
