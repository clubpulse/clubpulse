/**
 * How the overall score was built, for the score card. Pure: it reads the same `excused` flag overallScore does, so the
 * average shown here is the overall score itself, and a skipped check is listed but never averaged.
 */
import { overallScore, type MetricResult } from '@/lib/analysis/pose-metrics';

export type BreakdownRow = { key: string; label: string; score: number };

export type ScoreBreakdown = {
  counted: BreakdownRow[];
  skipped: { key: string; label: string }[];
  /** Equal to overallScore(metrics) */
  average: number;
  /** One calm line: "Average of 5 checks" or "Average of 5 checks · 2 skipped, not counted" */
  line: string;
};

export function scoreBreakdown(metrics: MetricResult[]): ScoreBreakdown {
  const counted = metrics.filter((m) => !m.excused).map((m) => ({ key: m.key, label: m.label, score: Math.round(m.score) }));
  const skipped = metrics.filter((m) => m.excused).map((m) => ({ key: m.key, label: m.label }));
  const n = counted.length;
  const base = `Average of ${n} ${n === 1 ? 'check' : 'checks'}`;
  return {
    counted,
    skipped,
    average: overallScore(metrics),
    line: skipped.length > 0 ? `${base} · ${skipped.length} skipped, not counted` : base,
  };
}
