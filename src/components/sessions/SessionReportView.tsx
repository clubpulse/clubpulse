'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, Dumbbell, Target, ThumbsUp } from 'lucide-react';
import type { SessionReport } from '@/lib/analysis/session';

const INK = '#0A1024';
const PANEL = '#121A36';
const LIME = '#C6FF1A';
const CREAM = '#F0E2BE';
const HEADING = { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800 } as const;
const card = { background: PANEL, border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 18 } as const;

const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function deltaLine(delta: number | null): string {
  if (delta === null) return 'First session of its kind.';
  if (delta === 0) return 'Level with your last session.';
  return `${delta > 0 ? '+' : ''}${delta} on your last session.`;
}

function Block({ icon: Icon, title, text }: { icon: typeof Activity; title: string; text: string }) {
  return (
    <section style={card}>
      <h2 style={{ ...HEADING, margin: 0, fontSize: 16, color: CREAM, display: 'flex', alignItems: 'center', gap: 8 }}><Icon aria-hidden size={18} color={LIME} />{title}</h2>
      <p style={{ margin: '8px 0 0', fontSize: 16, lineHeight: 1.5, color: '#FFFFFF' }}>{text}</p>
    </section>
  );
}

/** The same V6 report on web and in the phone's web view: session mark, ball strip, what worked, main focus, next drill. */
export function SessionReportView({ startedAt, mode, ballCount, avgMark, bestMark, report }: {
  startedAt: string; mode: string | null; ballCount: number; avgMark: number | null; bestMark: number | null; report: SessionReport;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const ball = picked === null ? null : report.ballBreakdown[picked] ?? null;
  const discipline = mode === 'bowling' ? 'Bowling' : mode === 'batting' ? 'Batting' : 'Technique';

  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 640, margin: '0 auto', color: '#FFFFFF' }}>
      <Link href="/coaching-history" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minHeight: 44, color: CREAM, textDecoration: 'none', fontSize: 14 }}>
        <ArrowLeft aria-hidden size={18} /> My Progress
      </Link>

      <header>
        <h1 style={{ ...HEADING, margin: 0, fontSize: 28, color: CREAM }}>Session report</h1>
        <p style={{ margin: '6px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.72)' }}>
          {discipline} · {day(startedAt)} · <span>{ballCount} {ballCount === 1 ? 'ball' : 'balls'}</span>
        </p>
      </header>

      <section style={{ ...card, background: INK, border: `1px solid ${LIME}55` }} aria-label="Session mark">
        <p style={{ margin: 0, fontSize: 12, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.72)', fontWeight: 600 }}>Session mark</p>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 6 }}>
          <span style={{ ...HEADING, fontSize: 52, lineHeight: 1, color: LIME }}>{avgMark ?? '-'}</span>
          <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.72)' }}>/100 average</span>
        </div>
        <p style={{ margin: '10px 0 0', fontSize: 15, color: '#FFFFFF' }}>
          {bestMark !== null && <span style={{ fontWeight: 700 }}>Best {bestMark}. </span>}{deltaLine(report.deltaVsPrevious)}
        </p>
        <p style={{ margin: '6px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.72)' }}>{report.headline}</p>
      </section>

      {report.ballBreakdown.length > 0 && (
        <section style={card} aria-label="Ball by ball">
          <h2 style={{ ...HEADING, margin: 0, fontSize: 16, color: CREAM }}>Ball by ball</h2>
          <div role="group" aria-label="Choose a ball" style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 72, marginTop: 12, overflowX: 'auto', paddingBottom: 2 }}>
            {report.ballBreakdown.map((b, i) => {
              const on = picked === i;
              return (
                <button key={b.id} type="button" onClick={() => setPicked(on ? null : i)} aria-pressed={on} aria-label={`Ball ${b.n}${b.mark !== null ? `, mark ${b.mark}` : ''}`}
                  style={{ flex: '1 0 28px', maxWidth: 56, minHeight: 44, height: `${Math.max(18, b.mark ?? 18)}%`, borderRadius: 8, border: `2px solid ${on ? LIME : 'transparent'}`, background: on ? LIME : `${LIME}66`, cursor: 'pointer', padding: 0, color: INK, fontWeight: 800, fontSize: 12 }}>
                  {b.n}
                </button>
              );
            })}
          </div>
          {ball ? (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.05)' }}>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Ball {ball.n}{ball.mark !== null ? ` · mark ${ball.mark}` : ''}{ball.shot ? ` · ${ball.shot}` : ''}</p>
              <p style={{ margin: '4px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>{ball.fix ?? 'No fix saved for this ball.'}</p>
            </div>
          ) : (
            <p style={{ margin: '10px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Tap a ball to see its mark and one fix.</p>
          )}
        </section>
      )}

      <Block icon={ThumbsUp} title="What worked" text={report.wentWell} />
      <Block icon={Target} title="Main focus" text={report.mainFix} />
      <Block icon={Dumbbell} title="Next session drill" text={report.nextSessionDrill} />

      <Link href="/analyse" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 52, borderRadius: 999, background: LIME, color: INK, fontWeight: 800, fontSize: 16, textDecoration: 'none' }}>
        Start another session
      </Link>
    </div>
  );
}
