import '@/components/phase07/p7.css';
import { READINESS_FIELDS } from '@/lib/wellness/readiness';
import { average, series, trendLine, type ReadinessDay } from '@/lib/wellness/trend';
import { ADULT_TREND_EMPTY, JUNIOR_TREND_EMPTY } from '@/lib/wellness/privacy-copy';

const COLOURS = { sleep: '#10251E', mood: '#9D174D', soreness: '#B45309', stress: '#0F766E' } as const;
const dayLabel = (d: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));

/** The last four weeks of readiness. Gaps are left as gaps. For every scale, higher is better. */
export function TrendChart({ days, rows, today, junior }: { days: string[]; rows: ReadinessDay[]; today: string; junior: boolean }) {
  return (
    <section aria-label="Your readiness over the last four weeks" className="p7-trend" style={{ padding: 16 }}>
      <h2 style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'inherit' }}>Readiness trend · last four weeks</h2>
      {rows.length === 0 ? <p>{junior ? JUNIOR_TREND_EMPTY : ADULT_TREND_EMPTY}</p> : (
        <>
          <div className="p7-trend-rows">
            {READINESS_FIELDS.map((f) => {
              const values = series(rows, f.key, days);
              return (
                <div key={f.key} className="p7-trend-row">
                  <div className="p7-trend-row-h">
                    <span>{f.label}</span>
                    <b>{average(rows, f.key) ?? '-'}</b>
                  </div>
                  <div className="p7-bars" role="img" aria-label={`${f.label} over the last four weeks. 5 is best. Gaps are days without a check-in.`}>
                    {values.map((v, i) => (
                      <i key={days[i]} style={{ height: v ? `${(v / 5) * 100}%` : '8%', opacity: v ? 1 : 0.22, background: COLOURS[f.key] }} title={v ? `${dayLabel(days[i])}: ${v} out of 5` : `${dayLabel(days[i])}: no check-in`} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          <p className="p7-trend-axis"><span>{dayLabel(days[0] ?? '')}</span><span>{dayLabel(days[days.length - 1] ?? '')}</span></p>
          <ul className="p7-legend">
            {READINESS_FIELDS.map((f) => <li key={f.key} style={{ ['--k' as string]: COLOURS[f.key] }}><span>{f.label}</span><b>{average(rows, f.key) ?? '-'}</b><small>average out of 5</small></li>)}
          </ul>
          <p style={{ margin: 0 }}>5 is best on every line: great sleep, good mood, fresh legs, calm head. Each bar is one day. A short faded bar is a day without a check-in. {trendLine(rows, today)}</p>
        </>
      )}
    </section>
  );
}
