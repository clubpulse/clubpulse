import '@/components/phase07/p7.css';
import { READINESS_FIELDS } from '@/lib/wellness/readiness';
import { average, series, trendLine, type ReadinessDay } from '@/lib/wellness/trend';

const COLOURS = { sleep: '#C6FF1A', mood: '#F472B6', soreness: '#FBBF24', stress: '#2DD4BF' } as const;
const W = 640, H = 220, PAD = { l: 28, r: 8, t: 10, b: 26 };
const dayLabel = (d: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`));

/** The last four weeks of readiness. Gaps are left as gaps. For every scale, higher is better. */
export function TrendChart({ days, rows, today }: { days: string[]; rows: ReadinessDay[]; today: string }) {
  const x = (i: number) => PAD.l + (i / Math.max(1, days.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - 1) / 4) * (H - PAD.t - PAD.b);
  const paths = READINESS_FIELDS.map((f) => {
    const s = series(rows, f.key, days);
    let d = ''; let pen = false;
    s.forEach((v, i) => { if (v === null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)} `; pen = true; });
    return { f, d, dots: s.map((v, i) => (v === null ? null : [x(i), y(v)] as const)).filter((p): p is readonly [number, number] => p !== null) };
  });
  return (
    <section aria-label="Your readiness over the last four weeks" className="p7-trend" style={{ padding: 16 }}>
      <h2 style={{ margin: '0 0 12px', fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#F472B6', fontFamily: 'inherit' }}>Readiness trend · last four weeks</h2>
      {rows.length === 0 ? <p>Your trend will appear here once you have checked in. It is private to you.</p> : (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Line chart of sleep, mood, soreness and stress scores from 1 to 5" style={{ width: '100%', height: 'auto' }}>
            {[1, 2, 3, 4, 5].map((v) => <g key={v}><line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.1)" /><text x={4} y={y(v) + 4} fontSize="11" fill="rgba(255,255,255,0.78)">{v}</text></g>)}
            {days.map((d, i) => (i % 7 === 0 || i === days.length - 1) && <g key={d}><line x1={x(i)} x2={x(i)} y1={PAD.t} y2={H - PAD.b} stroke="rgba(255,255,255,0.05)" /><text x={x(i)} y={H - 6} fontSize="11" textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'} fill="rgba(255,255,255,0.78)">{dayLabel(d)}</text></g>)}
            {paths.map(({ f, d, dots }) => <g key={f.key}><path d={d} fill="none" stroke={COLOURS[f.key]} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />{dots.map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r="2.5" fill={COLOURS[f.key]} />)}</g>)}
          </svg>
          <ul className="p7-legend">
            {READINESS_FIELDS.map((f) => <li key={f.key} style={{ ['--k' as string]: COLOURS[f.key] }}><span>{f.label}</span><b>{average(rows, f.key) ?? '-'}</b><small>average out of 5</small></li>)}
          </ul>
          <p style={{ margin: 0 }}>5 is best on every line: great sleep, good mood, fresh legs, calm head. {trendLine(rows, today)}</p>
        </>
      )}
    </section>
  );
}
