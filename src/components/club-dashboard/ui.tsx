// Small building blocks for the club dashboard: panels, KPI tiles, chips, bars. Server components, no client script.

import type { ReactNode } from 'react';
import '@/components/phase08/p8.css';
import type { Availability, Confidence, Load } from '@/lib/club-dashboard/types';

export function Panel({ title, note, children, className = '' }: { title: string; note?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`p8-panel rounded-2xl border border-white/10 bg-surface-1 p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-sm font-bold uppercase tracking-[0.1em] text-brand-sky">{title}</h2>
        {note ? <p className="text-xs text-white/70">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function Kpi({ label, value, hint, tone = 'sky' }: { label: string; value: ReactNode; hint?: string; tone?: 'sky' | 'gold' | 'green' | 'muted' }) {
  const colour = { sky: 'text-brand-sky', gold: 'text-brand-gold', green: 'text-emerald-300', muted: 'text-white/70' }[tone];
  return (
    <div className="p8-kpi rounded-2xl border border-white/10 bg-surface-2 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-white/70">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold leading-none ${colour}`}>{value}</p>
      {hint ? <p className="mt-2 text-xs text-white/70">{hint}</p> : null}
    </div>
  );
}

export function KpiGrid({ children }: { children: ReactNode }) {
  return <div className="p8-kpis grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>;
}

const CONFIDENCE: Record<Confidence, { text: string; cls: string }> = {
  high: { text: 'High confidence', cls: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200' },
  medium: { text: 'Medium confidence', cls: 'border-brand-gold/40 bg-brand-gold/10 text-brand-gold' },
  low: { text: 'Low confidence', cls: 'border-white/20 bg-white/5 text-white/70' },
};

export function ConfidenceChip({ level }: { level: Confidence }) {
  const c = CONFIDENCE[level];
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${c.cls}`}>{c.text}</span>;
}

type ChipTone = 'sky' | 'gold' | 'green' | 'red' | 'muted';
const TONE: Record<ChipTone, string> = {
  sky: 'border-brand-sky/40 bg-brand-sky/10 text-brand-sky',
  gold: 'border-brand-gold/40 bg-brand-gold/10 text-brand-gold',
  green: 'border-emerald-400/40 bg-emerald-400/10 text-emerald-200',
  red: 'border-rose-400/40 bg-rose-400/10 text-rose-200',
  muted: 'border-white/20 bg-white/5 text-white/70',
};
export function Chip({ tone = 'muted', children }: { tone?: ChipTone; children: ReactNode }) {
  return <span className={`p8-chip inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[tone]}`}>{children}</span>;
}

export const availabilityChip = (a: Availability) => <Chip tone={a === 'available' ? 'green' : a === 'doubtful' ? 'gold' : 'red'}>{a === 'available' ? 'Available' : a === 'doubtful' ? 'Doubtful' : 'Unavailable'}</Chip>;
export const loadChip = (l: Load) => <Chip tone={l === 'heavy' ? 'gold' : l === 'steady' ? 'sky' : 'muted'}>{l === 'heavy' ? 'Heavy load' : l === 'steady' ? 'Steady load' : 'Light load'}</Chip>;

/** A bar out of 100, or a plain "no score" when there is none. */
export function ScoreBar({ score }: { score: number | null }) {
  if (score === null) return <span className="text-xs text-white/70">No score yet</span>;
  return (
    <div className="flex items-center gap-2" role="img" aria-label={`Score ${score} out of 100`}>
      <div className="h-2.5 w-full min-w-[80px] overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-sky to-brand-gold" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
      </div>
      <span className="w-8 text-right text-sm font-bold tabular-nums text-white">{score}</span>
    </div>
  );
}

export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold text-white">{label}</span>
        <span className="tabular-nums text-white/70">{done} of {total} ({pct}%)</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`${label}: ${done} of ${total}`}>
        <div className="h-full rounded-full bg-gradient-to-r from-brand-sky to-brand-gold" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="p8-table -mx-1 overflow-x-auto px-1" role="region" aria-label="Table, scrolls sideways on small screens" tabIndex={0}><table className="w-full min-w-[420px] border-collapse text-left text-sm">{children}</table></div>;
}
export const Th = ({ children, right = false }: { children: ReactNode; right?: boolean }) => (
  <th scope="col" className={`border-b border-white/10 px-2 py-2 text-xs font-semibold uppercase tracking-[0.06em] text-white/70 ${right ? 'text-right' : ''}`}>{children}</th>
);
export const Td = ({ children, right = false }: { children: ReactNode; right?: boolean }) => (
  <td className={`border-b border-white/5 px-2 py-2.5 align-middle text-white/90 ${right ? 'text-right tabular-nums' : ''}`}>{children}</td>
);

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-white/15 px-3 py-4 text-sm text-white/70">{children}</p>;
}
