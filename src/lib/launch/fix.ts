// Pure. Picks the single weakest measured thing from a saved analysis as "the one fix", and the before and after for it.

import type { SavedAnalysis } from './../analysis/compare';
import { displayMetricLabel } from '../analysis/terminology';

export type Fix = { mark: number; before: number | null; fixKey: string | null; fixLabel: string | null; fixScore: number | null; fixBefore: number | null };

export function pickFix(latest: SavedAnalysis, previous: SavedAnalysis | null): Fix {
  const live = latest.metrics.filter((m) => !m.excused);
  const worst = live.length ? live.reduce((a, b) => (b.score < a.score ? b : a)) : null;
  const old = worst && previous ? previous.metrics.find((m) => m.key === worst.key && !m.excused) : null;
  return {
    mark: Math.round(latest.overall),
    before: previous ? Math.round(previous.overall) : null,
    fixKey: worst?.key ?? null, fixLabel: worst ? displayMetricLabel(worst.key, worst.label) : null,
    fixScore: worst ? Math.round(worst.score) : null,
    fixBefore: old ? Math.round(old.score) : null,
  };
}
