import { mean, sd } from './geometry';
import {
  BASELINE_MAX_CLIPS, BASELINE_MIN_CLIPS, FEATURES, METRIC_IDS, PHASES,
  type ClipSummary, type Feature, type Hand, type MetricId, type Phase,
} from './types';

export type MetricStat = {
  mean: number; sd: number; min: number; max: number; n: number;
  /** Average measurement noise (one sigma) of the clips behind this number. */
  noise: number;
};
export type FeatureStat = { mean: number; sd: number; n: number };
export type Reference = { clipId: string; frame: number; time: number };

/** A player's own usual action: per-phase averages and spread, and per-metric statistics. */
export type Baseline = {
  version: 1;
  hand: Hand;
  clipCount: number;
  metrics: Partial<Record<MetricId, MetricStat>>;
  phases: Record<Phase, Partial<Record<Feature, FeatureStat>>>;
  /** For each metric, the baseline clip closest to the average, so a finding can show it. */
  reference: Partial<Record<MetricId, Reference>>;
  /** Metrics too few baseline clips could measure. They are never compared. */
  skipped: Partial<Record<MetricId, string>>;
};

export type BaselineClip = { id: string; summary: ClipSummary; poseFramesId?: string | null };
export type BuildBaseline = { ok: true; baseline: Baseline } | { ok: false; reason: string };

export function buildBaseline(clips: BaselineClip[]): BuildBaseline {
  if (clips.length < BASELINE_MIN_CLIPS) return { ok: false, reason: `Mark at least ${BASELINE_MIN_CLIPS} clips as your baseline.` };
  if (clips.length > BASELINE_MAX_CLIPS) return { ok: false, reason: `A baseline uses at most ${BASELINE_MAX_CLIPS} clips.` };
  const hand = clips[0].summary.hand;
  if (clips.some((c) => c.summary.hand !== hand)) return { ok: false, reason: 'Baseline clips must all be bowled with the same arm.' };

  const metrics: Baseline['metrics'] = {};
  const reference: Baseline['reference'] = {};
  const skipped: Baseline['skipped'] = {};
  for (const id of METRIC_IDS) {
    const rows = clips.flatMap((c) => {
      const m = c.summary.metrics[id];
      return m ? [{ id: c.id, m }] : [];
    });
    if (rows.length < BASELINE_MIN_CLIPS) { skipped[id] = `Only ${rows.length} of your baseline clips could measure this.`; continue; }
    const values = rows.map((r) => r.m.value);
    const average = mean(values);
    metrics[id] = { mean: average, sd: sd(values), min: Math.min(...values), max: Math.max(...values), n: rows.length, noise: mean(rows.map((r) => r.m.noise)) };
    const nearest = rows.reduce((best, r) => (Math.abs(r.m.value - average) < Math.abs(best.m.value - average) ? r : best));
    reference[id] = { clipId: nearest.id, frame: nearest.m.frame, time: nearest.m.time ?? 0 };
  }

  const phases = {} as Baseline['phases'];
  for (const phase of PHASES) {
    const entry: Partial<Record<Feature, FeatureStat>> = {};
    for (const feature of FEATURES) {
      const values = clips.map((c) => c.summary.phases[phase]?.features[feature]).filter((v): v is number => typeof v === 'number');
      if (values.length >= BASELINE_MIN_CLIPS) entry[feature] = { mean: mean(values), sd: sd(values), n: values.length };
    }
    phases[phase] = entry;
  }
  return { ok: true, baseline: { version: 1, hand, clipCount: clips.length, metrics, phases, reference, skipped } };
}
