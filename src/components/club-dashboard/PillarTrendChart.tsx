// Eight weeks of club-wide pillar scores, 0 to 100. Inline SVG, no script. Community is not plotted: it is off.

import type { HeadCoachView } from '@/lib/club-dashboard/types';

const LINES = [
  { key: 'technique', label: 'Analysis', colour: '#EFC84A' },
  { key: 'wellness', label: 'Wellness', colour: '#C6FF1A' },
  { key: 'academy', label: 'Academy', colour: '#5EEAD4' },
] as const;

const W = 640, H = 260, L = 34, R = 12, T = 12, B = 30;

export function PillarTrendChart({ trend }: { trend: HeadCoachView['trend'] }) {
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(trend.length - 1, 1);
  const y = (v: number) => T + (1 - v / 100) * (H - T - B);
  const summary = LINES.map((l) => `${l.label} ${trend[0][l.key]} to ${trend[trend.length - 1][l.key]}`).join(', ');
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Pillar scores over ${trend.length} weeks, out of 100: ${summary}`}>
        {[0, 25, 50, 75, 100].map((g) => (
          <g key={g}>
            <line x1={L} x2={W - R} y1={y(g)} y2={y(g)} stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
            <text x={L - 6} y={y(g) + 4} textAnchor="end" fontSize="11" fill="rgba(232,237,245,0.55)">{g}</text>
          </g>
        ))}
        {trend.map((t, i) => <text key={t.week} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="rgba(232,237,245,0.55)">{t.week}</text>)}
        {LINES.map((l) => (
          <g key={l.key}>
            <polyline fill="none" stroke={l.colour} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={trend.map((t, i) => `${x(i)},${y(t[l.key])}`).join(' ')} />
            {trend.map((t, i) => <circle key={t.week} cx={x(i)} cy={y(t[l.key])} r="3" fill={l.colour} />)}
          </g>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
        {LINES.map((l) => <span key={l.key} className="inline-flex items-center gap-1.5"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: l.colour }} />{l.label}</span>)}
        <span className="inline-flex items-center gap-1.5 text-white/45"><span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full border border-dashed border-white/40" />Community: off until moderation exists</span>
      </figcaption>
    </figure>
  );
}
