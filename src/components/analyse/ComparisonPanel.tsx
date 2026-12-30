// "Compared with last time" and the run across several analyses. Used under an analysis on the
// Analyse page, and on a coach's view of a player's progress.

import type { Comparison, Trend } from '@/lib/analysis/compare';

const BLUE = '#C6FF1A';
const DIRECTION_COLOUR = { improving: '#22C55E', slipping: '#FBBF24', mixed: '#A3A3A3', steady: '#A3A3A3' } as const;

// Bars are scaled between the lowest and highest mark in the run, so a small rise is still visible
const barHeight = (mark: number, all: number[]) => {
  const lo = Math.min(...all); const hi = Math.max(...all);
  return hi === lo ? 70 : 30 + (70 * (mark - lo)) / (hi - lo);
};
const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function ComparisonPanel({ comparison, trend, title }: { comparison: Comparison | null; trend: Trend | null; title?: string }) {
  return (
    <div className="v8-cmp-panel mt-5 rounded-[10px] border px-4 py-4" style={{ borderColor: 'rgba(255,255,255,0.14)', borderTop: '3px solid #C6FF1A', background: '#101211', fontVariantNumeric: 'tabular-nums' }}>
      <p className="text-xs font-bold uppercase tracking-[0.14em]" style={{ color: BLUE }}>
        {title ?? (comparison ? `Compared with last time${comparison.when ? ` · ${day(comparison.when)}` : ''}` : 'Your first of this kind')}
      </p>

      {!comparison ? (
        <p className="mt-1.5 text-sm leading-relaxed text-neutral-200">
          This is the first one of this kind saved. Next time this shows what got better and what did not.
        </p>
      ) : (
        <>
          <div className="v8-cmp" aria-label={`Mark ${comparison.overallBefore} last time, ${comparison.overallNow} now`}>
            <div>
              <span>Last clip</span>
              <strong className="v8-num">{comparison.overallBefore}</strong>
              <i style={{ width: `${Math.max(8, comparison.overallBefore)}%` }} />
            </div>
            <div>
              <span>This clip</span>
              <strong className="v8-num">{comparison.overallNow}</strong>
              <i data-now style={{ width: `${Math.max(8, comparison.overallNow)}%` }} />
            </div>
            <p className="v8-delta" data-delta={comparison.overallNow >= comparison.overallBefore ? 'up' : 'down'}>
              {comparison.overallNow === comparison.overallBefore ? 'Same mark' : comparison.overallNow > comparison.overallBefore ? `Up ${comparison.overallNow - comparison.overallBefore}` : `Down ${comparison.overallBefore - comparison.overallNow}`}
            </p>
          </div>
          <p className="mt-2 text-base font-semibold leading-snug text-white">{comparison.headline}</p>
          {([
            ['What got better', comparison.better, '#22C55E'],
            ['What did not get better', comparison.worse, '#FBBF24'],
            ['About the same', comparison.same, '#A3A3A3'],
          ] as const).map(([heading, list, colour]) => list.length > 0 && (
            <div key={heading} className="mt-3">
              <p className="text-xs font-bold uppercase tracking-[0.12em]" style={{ color: colour }}>{heading}</p>
              <ul className="mt-1 space-y-1.5">
                {list.map((c) => (
                  <li key={c.key} className="text-sm leading-relaxed text-neutral-200">
                    <span className="font-semibold text-white">{c.label}</span> ({c.before} to {c.now}): {c.text}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {comparison.better.length + comparison.worse.length + comparison.same.length === 0 && (
            <p className="mt-1.5 text-sm text-neutral-300">The two clips did not share any measures to compare.</p>
          )}
        </>
      )}

      {trend && (
        <div className="mt-4 border-t pt-3" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          <p className="text-xs font-bold uppercase tracking-[0.12em]" style={{ color: BLUE }}>The trend</p>
          {/* The run of overall marks as bars, oldest on the left */}
          <div className="mt-2 flex items-end gap-1.5" style={{ height: 64 }} role="img" aria-label={trend.text}>
            {trend.marks.map((mark, i) => (
              <div key={i} className="flex flex-1 flex-col items-center justify-end" style={{ height: '100%', maxWidth: 44 }}>
                <span aria-hidden className="mb-0.5 text-xs font-semibold" style={{ color: i === trend.marks.length - 1 ? '#fff' : 'rgba(245,244,239,0.62)' }}>{Math.round(mark)}</span>
                <div style={{ width: '100%', height: `calc((100% - 16px) * ${barHeight(mark, trend.marks) / 100})`, borderRadius: 2, background: i === trend.marks.length - 1 ? BLUE : 'rgba(198,255,26,0.35)' }} />
              </div>
            ))}
          </div>
          <p className="mt-1 text-xs" style={{ color: 'rgba(245,244,239,0.55)' }}>Bars are scaled between your lowest and highest mark in this run, oldest on the left.</p>
          <p className="mt-2 text-sm leading-relaxed text-neutral-200">{trend.text}</p>
          {trend.measures.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {trend.measures.map((m) => (
                <li key={m.key} className="text-sm leading-relaxed text-neutral-200">
                  <span className="font-semibold" style={{ color: DIRECTION_COLOUR[m.direction] }}>{m.label}</span>: {m.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
