'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { Activity, ArrowLeft, ChevronRight, Dumbbell, Target, ThumbsUp, TrendingDown, TrendingUp, VideoOff } from 'lucide-react';
import type { SessionReport } from '@/lib/analysis/session';
import type { BallNote } from '@/lib/analysis/ball-notes';
import { CoachNotes, NoteComposer } from '@/components/sessions/BallNotes';
import { defaultBall, pickHighlights, type BallDetail } from '@/lib/analysis/session-detail';
import { DownloadReportButton } from '@/components/reports/DownloadReportButton';
import { SessionProgressPanel } from '@/components/reports/SessionProgressPanel';
import type { SessionProgress } from '@/lib/reports/session-progress';

const INK = '#0A1024';
const PANEL = '#121A36';
const LIME = '#C6FF1A';
const CREAM = '#F0E2BE';
const HEADING = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 } as const;
const card = { background: PANEL, border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 18 } as const;

const PINK = '#F8509A';
const scoreColour = (n: number | null) => (n === null ? 'rgba(255,255,255,0.4)' : n >= 70 ? LIME : n >= 50 ? CREAM : PINK);
const measured = (m: BallDetail['metrics'][number]) => (m.value === null ? null : `${Math.round(m.value * 10) / 10}${m.unit ? ` ${m.unit}` : ''}`);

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
export function SessionReportView({ startedAt, mode, ballCount, avgMark, bestMark, report, details = [], notes = {}, viewer = 'player', sessionParam, progress = null, previousStill = null, currentStill = null, thumbs, ballStills = {} }: {
  startedAt: string; mode: string | null; ballCount: number; avgMark: number | null; bestMark: number | null; report: SessionReport;
  /** Per-ball replay and biomechanics. Optional so the report still renders from the saved report alone. */
  details?: BallDetail[];
  /** Coach notes by ball (analysis result) id */
  notes?: Record<string, BallNote[]>;
  /** A linked coach can add notes; the player reads and hears them */
  viewer?: 'player' | 'coach';
  sessionParam?: string;
  progress?: SessionProgress | null;
  previousStill?: { url: string; label: string } | null;
  currentStill?: { url: string; label: string } | null;
  thumbs?: Array<{ url: string; label: string } | null>;
  ballStills?: Record<string, Array<{ key: string; label: string; url: string }>>;
}) {
  const [picked, setPicked] = useState<number | null>(() => (details.length ? defaultBall(details) : null));
  const panel = useRef<HTMLElement | null>(null);
  const ball = picked === null ? null : report.ballBreakdown[picked] ?? null;
  const detail = picked === null ? null : details[picked] ?? null;
  const highlights = details.length > 1 ? pickHighlights(details) : { top: [], bottom: [] };
  const choose = (i: number, scroll = false) => {
    setPicked(i);
    if (scroll) requestAnimationFrame(() => { panel.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); panel.current?.focus({ preventScroll: true }); });
  };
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
                <button key={b.id} type="button" onClick={() => choose(i)} aria-pressed={on} aria-label={`Ball ${b.n}${b.mark !== null ? `, mark ${b.mark}` : ''}`}
                  style={{ position: 'relative', flex: '1 0 28px', maxWidth: 56, minHeight: 44, height: `${Math.max(18, b.mark ?? 18)}%`, borderRadius: 8, border: `2px solid ${on ? LIME : 'transparent'}`, background: on ? LIME : `${LIME}66`, cursor: 'pointer', padding: 0, color: INK, fontWeight: 800, fontSize: 12 }}>
                  {b.n}
                  {(notes[b.id]?.length ?? 0) > 0 && <span data-note-dot aria-label="Has a coach note" style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, borderRadius: 999, background: '#2DD4BF', border: `1px solid ${INK}` }} />}
                </button>
              );
            })}
          </div>
          {ball && !detail && (
            <div style={{ marginTop: 12, padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.05)' }}>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Ball {ball.n}{ball.mark !== null ? ` · mark ${ball.mark}` : ''}{ball.shot ? ` · ${ball.shot}` : ''}</p>
              <p style={{ margin: '4px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>{ball.fix ?? 'No fix saved for this ball.'}</p>
            </div>
          )}
          {!ball && <p style={{ margin: '10px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Tap a ball to see its mark and one fix.</p>}
        </section>
      )}

      {detail && (
        <section ref={panel} tabIndex={-1} aria-label={`Ball ${detail.n} detail`} data-ball-detail={detail.n} style={{ ...card, display: 'grid', gap: 14, outline: 'none' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
            <h2 style={{ ...HEADING, margin: 0, fontSize: 18, color: CREAM }}>Ball {detail.n}{detail.shot ? ` · ${detail.shot}` : ''}</h2>
            <p style={{ margin: 0, whiteSpace: 'nowrap' }}><span style={{ ...HEADING, fontSize: 32, color: scoreColour(detail.mark) }}>{detail.mark ?? '-'}</span><span style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}> /100</span></p>
          </div>

          {detail.clipUrl ? (
            <video key={detail.id} src={detail.clipUrl} controls playsInline preload="metadata" aria-label={`Replay of ball ${detail.n}`}
              style={{ width: '100%', maxHeight: 360, borderRadius: 12, background: INK, border: '1px solid rgba(255,255,255,0.12)', display: 'block' }} />
          ) : (
            <div role="note" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 96, borderRadius: 12, background: INK, border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>
              <VideoOff aria-hidden size={18} /> No replay saved for this ball
            </div>
          )}

          {(detail.speedKph !== null || detail.line || detail.length) && (
            <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.85)' }}>
              {[detail.speedKph !== null ? `${detail.speedKph} km/h` : null, detail.line, detail.length].filter(Boolean).join(' · ')}
            </p>
          )}

          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}><span style={{ fontWeight: 700, color: CREAM }}>One fix: </span>{detail.fix ?? 'No fix saved for this ball.'}</p>
          {(ballStills[detail.id] ?? []).length > 0 ? (
            <ul aria-label="Phase stills" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
              {(ballStills[detail.id] ?? []).map((s) => (
                <li key={s.key} style={{ display: 'grid', gridTemplateColumns: '96px 1fr', gap: 10, alignItems: 'start' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.url} alt={`${s.label} still`} style={{ width: 96, borderRadius: 8, background: INK }} />
                  <div>
                    <p style={{ margin: 0, fontWeight: 700 }}>{s.label}</p>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>{s.label}. {detail.fix ?? 'Look at this moment on the clip.'}</p>
                    <p style={{ margin: '4px 0 0', fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>What to look for: {detail.weakest ?? detail.fix ?? 'the body position at this phase'}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>Stills not available for this older clip.</p>
          )}

          <CoachNotes notes={notes[detail.id] ?? []} ballId={detail.id} viewer={viewer} />
          {viewer === 'coach' && <NoteComposer key={detail.id} ballId={detail.id} ballNumber={detail.n} />}

          {detail.metrics.length > 0 && (
            <ul aria-label="Biomechanics" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
              {detail.metrics.map((m) => (
                <li key={m.key} data-excused={m.excused ? 'true' : undefined} style={{ display: 'grid', gap: 6, padding: '10px 12px', borderRadius: 12, background: 'rgba(255,255,255,0.05)', opacity: m.excused ? 0.55 : 1 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, fontSize: 14 }}>
                    <span style={{ fontWeight: 600 }}>{m.label}{m.excused && <span style={{ fontWeight: 400, color: 'rgba(255,255,255,0.72)' }}> (not counted)</span>}</span>
                    <span style={{ whiteSpace: 'nowrap' }}>
                      {measured(m) && <span style={{ color: 'rgba(255,255,255,0.72)', marginRight: 8 }}>{measured(m)}</span>}
                      <span style={{ fontWeight: 800, color: m.excused ? 'rgba(255,255,255,0.72)' : scoreColour(m.score) }}>{m.score ?? '-'}</span>
                      <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12 }}>/100</span>
                    </span>
                  </div>
                  <div aria-hidden style={{ height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.1)' }}>
                    <div style={{ width: `${m.score ?? 0}%`, height: '100%', borderRadius: 2, background: m.excused ? 'rgba(255,255,255,0.4)' : scoreColour(m.score) }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {(highlights.top.length > 0 || highlights.bottom.length > 0) && (
        <section aria-label="Highlights" style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ ...HEADING, margin: 0, fontSize: 20, color: CREAM }}>Highlights</h2>
          {([['Top balls', TrendingUp, highlights.top, 'top'], ['Bottom balls to work on', TrendingDown, highlights.bottom, 'bottom']] as const).map(([title, Icon, list, key]) => list.length > 0 && (
            <div key={key} data-highlights={key} style={card}>
              <h3 style={{ ...HEADING, margin: 0, fontSize: 16, color: CREAM, display: 'flex', alignItems: 'center', gap: 8 }}><Icon aria-hidden size={18} color={key === 'top' ? LIME : PINK} />{key === 'top' ? `Top ${list.length}` : `Bottom ${list.length}`} <span style={{ fontWeight: 400, fontFamily: 'inherit', fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>{title.replace(/^(Top|Bottom) balls/, 'balls')}</span></h3>
              <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'grid', gap: 6 }}>
                {list.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => choose(d.n - 1, true)} data-highlight-ball={d.n}
                      style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 56, padding: '8px 12px', borderRadius: 12, border: `1px solid ${picked === d.n - 1 ? LIME : 'rgba(255,255,255,0.12)'}`, background: INK, color: '#FFFFFF', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}>
                      <span style={{ ...HEADING, fontSize: 24, minWidth: 44, color: scoreColour(d.mark) }}>{d.mark}</span>
                      <span style={{ flex: 1, minWidth: 0, display: 'grid', gap: 2 }}>
                        <span style={{ fontSize: 14, fontWeight: 700 }}>Ball {d.n}{d.shot ? ` · ${d.shot}` : ''}</span>
                        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {key === 'top' ? (d.strongest ? `Strongest: ${d.strongest}` : d.fix ?? 'Clean ball') : (d.fix ?? (d.weakest ? `Work on ${d.weakest.toLowerCase()}` : 'Work on this ball'))}
                        </span>
                      </span>
                      <ChevronRight aria-hidden size={18} color="rgba(255,255,255,0.6)" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}

      <Block icon={ThumbsUp} title="What worked" text={report.wentWell} />
      <Block icon={Target} title="Main focus" text={report.mainFix} />
      <Block icon={Dumbbell} title="Next session drill" text={report.nextSessionDrill} />

      {sessionParam && <SessionProgressPanel progress={progress} sessionParam={sessionParam} previousStill={previousStill} currentStill={currentStill} thumbs={thumbs} />}
      {sessionParam && (
        <DownloadReportButton
          href={`/api/reports/analysis?session=${encodeURIComponent(sessionParam)}${detail ? `&ball=${encodeURIComponent(detail.id)}` : ''}`}
          filename="shiftup-analysis.pdf"
        />
      )}

      {viewer === 'player' && <Link href="/analyse" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 52, borderRadius: 999, background: LIME, color: INK, fontWeight: 800, fontSize: 16, textDecoration: 'none' }}>
        Start another session
      </Link>}
    </div>
  );
}
