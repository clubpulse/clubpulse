import { describe } from '@/lib/accuracy/describe';
import type { Measure } from '@/lib/accuracy/measure';
import type { AccuracyId } from '@/lib/accuracy/targets';

const BADGE_STYLE: Record<'confident' | 'range' | 'withheld', string> = {
  confident: 'bg-emerald-100 text-emerald-900',
  range: 'bg-amber-100 text-amber-900',
  withheld: 'bg-neutral-200 text-neutral-800',
};

/**
 * One metric: the value with its error and a confidence badge, a range and the reason, or a plain "not shown".
 * Which of the three is decided by the accuracy gate, not here: this only draws what `describe` returns.
 */
export function MetricReadout({ id, measure }: { id: AccuracyId; measure: Measure | undefined }) {
  const r = describe(id, measure);
  return (
    <div className="rounded-lg border border-neutral-200 p-3" data-testid={`metric-${id}`} data-badge={r.badge}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">{r.label}</h3>
        <span className={`rounded-full px-2 py-0.5 text-xs ${BADGE_STYLE[r.badge]}`}>{r.badgeText}</span>
      </div>
      <p className="mt-1 text-lg font-semibold">{r.headline ?? 'Not shown'}</p>
      {r.reason && <p className="mt-1 text-sm text-neutral-700">{r.reason}</p>}
      {r.meaning && <p className="mt-2 text-sm text-neutral-600"><span className="font-medium">What this means: </span>{r.meaning}</p>}
      <p className="mt-2 text-xs text-neutral-500">Estimate from phone video, not a lab measurement.</p>
    </div>
  );
}

export function MetricReadouts({ ids, measures }: { ids: AccuracyId[]; measures: Partial<Record<AccuracyId, Measure>> }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {ids.map((id) => <MetricReadout key={id} id={id} measure={measures[id]} />)}
    </div>
  );
}
