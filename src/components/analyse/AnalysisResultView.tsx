'use client';

// Video-first analysis results. Presentation only: every number arrives as a prop from the analysis that already ran.
// Used live by AnalyseClient after a clip is analysed, and by the design preview. The video is driven from here (play, pause, speed,
// scrubbing). The measurements and figure are those of the measured key position, and the labels say so.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { formatRange, formatValue, type Hand, type Landmark, type MetricResult, type Mode, type ShotType, type View } from '@/lib/analysis/pose-metrics';
import type { Comparison, Trend } from '@/lib/analysis/compare';
import { getReference } from '@/lib/analysis/reference';
import { PhaseStill } from '@/components/analyse/PhaseStill';
import { ComparisonPanel } from '@/components/analyse/ComparisonPanel';

type Pose = Landmark[];

export type Moment = { key: string; label: string; at: number };

export type AnalysisResultProps = {
  title: string;
  dateLabel: string;
  mark: number;
  poster: string | null;
  /** Contact frame. Falls back to the poster. Null shows the empty still state. */
  contactStill?: string | null;
  /** Phase stills from the same clip, already carrying the pose overlay when they were captured that way. */
  phaseStills?: Array<{ key: string; label: string; src: string }>;
  /** Paint the pose overlay on the contact still. Off when the still already carries it. */
  overlayStill?: boolean;
  src?: string | null;
  duration: number;
  moments: Moment[];
  pose: Pose;
  poseSize: [number, number];
  metrics: MetricResult[];
  focus: { heading: string; cue: string };
  comparison: Comparison | null;
  trend: Trend | null;
  replayHref: string | null;
  drillsHref: string | null;
  /** Opens the in-page 3D replay when there is no separate route for it. */
  onOpenReplay?: () => void;
  /** Which moment the metrics and the figure belong to (the measured key position). Defaults to the last moment. */
  measuredKey?: string;
  mode?: Mode;
  hand?: Hand;
  view?: View;
  shot?: ShotType;
};

const SPEEDS = [0.25, 0.5, 1] as const;
const band = (score: number) => (score >= 85 ? 'On target' : score >= 60 ? 'Close' : 'Needs work');
const clock = (s: number) => {
  if (!Number.isFinite(s) || s < 0) return '0:00.0';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.round((s % 1) * 10))}`;
};

export function AnalysisResultView(p: AnalysisResultProps) {
  const measured = p.moments.find((m) => m.key === p.measuredKey) ?? p.moments[p.moments.length - 1];
  const [t, setT] = useState(measured?.at ?? 0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(0.5);
  const [failed, setFailed] = useState(false);
  const vref = useRef<HTMLVideoElement>(null);
  const hasVideo = Boolean(p.src) && !failed;
  useEffect(() => { const v = vref.current; if (v) v.playbackRate = speed; }, [speed, hasVideo]);
  useEffect(() => {
    const v = vref.current; if (!v) return;
    if (playing) { void v.play().catch(() => setPlaying(false)); } else v.pause();
  }, [playing]);
  useEffect(() => { const v = vref.current; if (v && !playing && Math.abs(v.currentTime - t) > 0.02) v.currentTime = t; }, [t, playing]);
  const step = 1 / 30;
  const moments = p.moments.length ? p.moments : [{ key: 'key', label: 'Contact', at: 0 }];
  const active = moments.reduce((a, m) => (Math.abs(m.at - t) < Math.abs(a.at - t) ? m : a), moments[0]);
  if (!active) return null;
  const mark = Number.isFinite(p.mark) ? Math.round(p.mark) : null;
  const measuredLabel = (measured ?? active).label;
  const frameCaption = measuredLabel.toLowerCase() === 'contact' ? 'Contact frame' : `Measured frame at ${measuredLabel.toLowerCase()}`;
  const mode = p.mode ?? 'batting';
  const hand = p.hand ?? 'right';
  const view = p.view ?? 'side';
  const reference = getReference(mode, mode === 'batting' ? (p.shot ?? 'drive') : undefined, view);
  const otherView: View = view === 'side' ? 'front' : 'side';

  return (
    <div className="v8-ar v8-studio">
      <header className="v8-ar-head">
        <div>
          <p className="v8-eyebrow" data-tone="teal">{p.dateLabel}</p>
          <h2 className="v8-ar-title">{p.title}</h2>
        </div>
        <p className="v8-ar-mark" aria-label={mark == null ? 'Technique Mark not enough to judge' : `Technique Mark ${mark} out of 100`}><span className="v8-num">{mark ?? 'not enough to judge'}</span><small>Technique Mark, out of 100</small></p>
      </header>

      <section className="v8-ar-player" aria-label="Video">
        <div className="v8-ar-frame">
          {hasVideo ? (
            <video ref={vref} src={p.src ?? undefined} poster={p.poster ?? undefined} playsInline muted controls={false} preload="auto" aria-label="The analysed clip"
              onTimeUpdate={(e) => { if (playing) setT(e.currentTarget.currentTime); }} onEnded={() => setPlaying(false)} onError={() => { setFailed(true); setPlaying(false); }} />
          ) : p.poster ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.poster} alt="" />
          ) : null}
          {!hasVideo && <p className="v8-ar-note" role="status">The clip could not be played here. The measurements come from the analysis you just ran.</p>}
          <span className="v8-ar-chip">{active.label}</span>
        </div>

        <div className="v8-ar-transport" role="group" aria-label="Playback">
          <button type="button" aria-label="Back one frame" onClick={() => setT((v) => Math.max(0, v - step))}><SkipBack size={18} aria-hidden /></button>
          <button type="button" aria-label={playing ? 'Pause' : 'Play'} data-primary onClick={() => setPlaying((v) => !v)}>
            {playing ? <Pause size={20} aria-hidden /> : <Play size={20} aria-hidden />}
          </button>
          <button type="button" aria-label="Forward one frame" onClick={() => setT((v) => Math.min(Number.isFinite(p.duration) ? p.duration : v, v + step))}><SkipForward size={18} aria-hidden /></button>
          <div className="v8-ar-scrub">
            <input type="range" aria-label="Position" min={0} max={Number.isFinite(p.duration) ? p.duration : 1} step={step} value={Number.isFinite(t) ? t : 0} onChange={(e) => setT(Number(e.target.value))} />
            <div className="v8-ar-phases" aria-hidden>
              {moments.map((m) => <i key={m.key} style={{ left: `${Math.max(0, Math.min(100, (m.at / Math.max(Number.isFinite(p.duration) ? p.duration : 0.01, 0.01)) * 100))}%` }} data-on={m.key === active.key ? 'true' : undefined} />)}
            </div>
          </div>
          <span className="v8-ar-time v8-num">{clock(t)}</span>
          <div className="v8-ar-speeds" role="group" aria-label="Speed">
            {SPEEDS.map((s) => <button key={s} type="button" aria-pressed={s === speed} onClick={() => setSpeed(s)}>{s}x</button>)}
          </div>
        </div>

        <div className="v8-ar-moments" role="group" aria-label="Key moments">
          {moments.map((m) => (
            <button key={m.key} type="button" aria-pressed={m.key === active.key} onClick={() => setT(m.at)}>
              <strong>{m.label}</strong><small className="v8-num">{clock(m.at)}</small>
            </button>
          ))}
        </div>
      </section>

      <div className="v8-ar-grid">
        <section className="v8-ar-stage" aria-label="Measurements">
          <table className="v8-ar-table">
            <caption className="v8-eyebrow">Measured at {(measured ?? active).label.toLowerCase()}</caption>
            <thead><tr><th scope="col">Measure</th><th scope="col">You</th><th scope="col">Target</th><th scope="col">Reading</th></tr></thead>
            <tbody>
              {p.metrics.map((m) => (
                <tr key={m.key}>
                  <th scope="row">{m.label}</th>
                  <td className="v8-num">{m.excused || m.confidence === 'low' || !Number.isFinite(m.value) ? 'not enough to judge' : formatValue(m)}</td>
                  <td>{formatRange(m)}</td>
                  <td>{m.excused || m.confidence === 'low' || !Number.isFinite(m.score) ? 'not enough to judge' : <><span className="v8-ar-bar" aria-hidden><i style={{ width: `${Math.max(4, Math.min(100, m.score))}%` }} data-band={band(m.score)} /></span>{band(m.score)}</>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <aside className="v8-ar-side" aria-label="Feedback">
          <div className="v8-ar-focus">
            <p className="v8-eyebrow" data-tone="lime">Technical focus</p>
            <p className="v8-ar-focus-head">{p.focus.heading}</p>
            <p className="v8-ar-cue">{p.focus.cue}</p>
          </div>
          {p.phaseStills && p.phaseStills.length > 0 && (
            <div className="v8-ar-stills" aria-label="Phase stills">
              <p className="v8-eyebrow">Phase stills</p>
              <ul>
                {p.phaseStills.map((s) => (
                  <li key={s.key}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.src} alt={`${s.label} still`} />
                    <strong>{s.label}</strong>
                    <span>{s.label}</span>
                    <span>What to look for: {p.focus.heading}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="v8-ar-fig">
            <p className="v8-eyebrow">{frameCaption}</p>
            <PhaseStill
              src={p.contactStill ?? p.poster}
              pose={p.pose}
              metrics={p.metrics}
              mode={mode}
              hand={hand}
              view={view}
              shot={mode === 'batting' ? (p.shot ?? 'drive') : undefined}
              overlay={p.overlayStill ?? false}
              label={frameCaption}
            />
            <p className="v8-ar-legend">Gold is on target, amber is close, red needs work. Readings are estimates from the video, not a coaching verdict.</p>
          </div>
          <div className="v8-ar-ref">
            <p className="v8-eyebrow">{reference.title}</p>
            <p className="v8-ar-cue">{reference.moment}. No cleared photograph of the textbook position is available. The ranges in the measurements are the same coaching targets.</p>
            <p className="v8-ar-legend">The textbook ranges are for a {hand === 'right' ? 'right' : 'left'}-handed player seen {view === 'side' ? 'side-on' : 'front-on'}, so the clip may face the other way.</p>
            <details>
              <summary>What the textbook says</summary>
              <ul>
                {reference.checkpoints.map((point) => <li key={point}>{point}</li>)}
              </ul>
              {reference.sources.length > 0 ? (
                <p className="v8-ar-legend">
                  Based on:{' '}
                  {reference.sources.map((sourceItem, i) => (
                    <span key={sourceItem.url}>
                      {i > 0 && '; '}
                      <a href={sourceItem.url} target="_blank" rel="noreferrer">{sourceItem.label}</a>
                    </span>
                  ))}
                  , and standard coaching practice.
                </p>
              ) : (
                <p className="v8-ar-legend">Based on standard coaching practice.</p>
              )}
            </details>
            <p className="v8-ar-legend">Film a {otherView === 'side' ? 'side-on' : 'front-on'} clip to have this side of your technique measured too.</p>
          </div>
          <div className="v8-ar-links">
            {p.onOpenReplay && <button type="button" className="v8-btn" data-variant="primary" onClick={p.onOpenReplay}>Open 3D replay</button>}
            {p.replayHref && !p.onOpenReplay && <Link href={p.replayHref} className="v8-btn" data-variant="primary">Open 3D replay</Link>}
            {p.drillsHref && <Link href={p.drillsHref} className="v8-btn" data-variant="ghost">Academy drills for this focus</Link>}
          </div>
          <ComparisonPanel comparison={p.comparison} trend={p.trend} title="Against your last clip" />
        </aside>
      </div>
    </div>
  );
}
