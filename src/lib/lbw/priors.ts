import type { BowlerClass, Gauss, PitchMeta, Prior } from './types';

/**
 * What a delivery usually does at the bounce, on a kind of pitch, for a kind of bowler: three numbers (rebound, share of pace kept, sideways kick),
 * each a mean and a variance across deliveries. Learned from measured deliveries, never from the delivery being predicted.
 */
export type PriorEntry = {
  level: 'type' | 'surface' | 'class';
  bowlerClass: BowlerClass;
  surface?: string;
  grassCover?: string;
  moisture?: string;
  wear?: string;
  n: number;
  prior: Prior;
};
export type PriorTable = PriorEntry[];

/** Broad, ignorant numbers for when nothing has been learned yet. */
export const FALLBACK_PRIOR: Record<BowlerClass, Prior> = {
  pace: { e: { m: 0.62, v: 0.1 ** 2 }, rz: { m: 0.8, v: 0.06 ** 2 }, k: { m: 0, v: 0.04 ** 2 } },
  spin: { e: { m: 0.62, v: 0.1 ** 2 }, rz: { m: 0.8, v: 0.06 ** 2 }, k: { m: 0, v: 0.2 ** 2 } },
};

/** How many deliveries a more specific prior needs before it counts as much as the broader one it refines. */
export const PRIOR_STRENGTH = 15;
const MIN_N = 8;

export type Observation = { meta: PitchMeta; bowlerClass: BowlerClass; e: Gauss; rz: Gauss; k: Gauss };

const KEYS = ['e', 'rz', 'k'] as const;

function summarise(group: Observation[]): Prior {
  const out = {} as Prior;
  for (const key of KEYS) {
    const xs = group.map((o) => o[key].m);
    const n = xs.length;
    const m = xs.reduce((a, b) => a + b, 0) / n;
    const s2 = xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1);
    const meas = group.reduce((a, o) => a + o[key].v, 0) / n;
    // What is left after taking out the measuring noise, kept above a floor so one lucky group cannot claim certainty.
    out[key] = { m, v: Math.max(s2 - meas, 0.3 * s2, 1e-6) };
  }
  return out;
}

export function learnPriors(obs: Observation[]): PriorTable {
  const table: PriorTable = [];
  const group = (keyOf: (o: Observation) => string) => {
    const g = new Map<string, Observation[]>();
    for (const o of obs) { const k = keyOf(o); (g.get(k) ?? g.set(k, []).get(k)!).push(o); }
    return g;
  };
  for (const [, g] of group((o) => o.bowlerClass)) {
    if (g.length >= MIN_N) table.push({ level: 'class', bowlerClass: g[0].bowlerClass, n: g.length, prior: summarise(g) });
  }
  for (const [, g] of group((o) => `${o.bowlerClass}|${o.meta.surface}`)) {
    if (g.length >= MIN_N) table.push({ level: 'surface', bowlerClass: g[0].bowlerClass, surface: g[0].meta.surface, n: g.length, prior: summarise(g) });
  }
  for (const [, g] of group((o) => `${o.bowlerClass}|${o.meta.surface}|${o.meta.grassCover}|${o.meta.moisture}|${o.meta.wear}`)) {
    if (g.length >= MIN_N) {
      const m = g[0].meta;
      table.push({ level: 'type', bowlerClass: g[0].bowlerClass, surface: m.surface, grassCover: m.grassCover, moisture: m.moisture, wear: m.wear, n: g.length, prior: summarise(g) });
    }
  }
  return table;
}

function blend(parent: Prior, child: Prior, w: number): Prior {
  const mix = (a: Gauss, b: Gauss): Gauss => ({ m: (1 - w) * a.m + w * b.m, v: (1 - w) * a.v + w * b.v });
  return { e: mix(parent.e, child.e), rz: mix(parent.rz, child.rz), k: mix(parent.k, child.k) };
}

/**
 * The prior for a delivery: the bowler class's, refined by the surface's, refined by the full pitch type's, each in proportion to how many deliveries it
 * was learned from. With no pitch details the class prior stands; with nothing learned, the broad fallback.
 */
export function resolvePrior(table: PriorTable, meta: PitchMeta | undefined, cls: BowlerClass): { prior: Prior; source: 'pitch-type' | 'global' } {
  let prior = table.find((e) => e.level === 'class' && e.bowlerClass === cls)?.prior ?? FALLBACK_PRIOR[cls];
  let specific = false;
  if (meta) {
    const surface = table.find((e) => e.level === 'surface' && e.bowlerClass === cls && e.surface === meta.surface);
    if (surface) { prior = blend(prior, surface.prior, surface.n / (surface.n + PRIOR_STRENGTH)); specific = true; }
    const type = table.find((e) => e.level === 'type' && e.bowlerClass === cls && e.surface === meta.surface && e.grassCover === meta.grassCover && e.moisture === meta.moisture && e.wear === meta.wear);
    if (type) { prior = blend(prior, type.prior, type.n / (type.n + PRIOR_STRENGTH)); specific = true; }
  }
  return { prior, source: specific ? 'pitch-type' : 'global' };
}
