'use client';
// Throw, Catch and Ground fielding. A camera-angle guide, then one clip (filmed on the phone or chosen from the
// device), read in the browser with the same RTMDet and RTMPose models as batting and bowling. The result is saved, and when it was
// opened from a lesson the lesson reads the score back.
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useOnline } from '@/lib/use-online';
import { Glyph } from '@/components/icons/Glyph';
import { ConsentForm } from '@/components/academy/v1/ConsentForm';
import { PASS_MARK } from '@/lib/academy-v1/rules';
import { FIELDING_GUIDES, FIELDING_LABELS, analyseFielding, type FieldingOutcome, type FieldingType } from '@/lib/analysis/fielding';
import type { Landmark } from '@/lib/analysis/pose-metrics';
import { RtmLandmarker } from '@/lib/analysis/rtm-engine';
import { MODEL_UNAVAILABLE } from '@/lib/analysis/far-pipeline';
import { SkeletonBeside } from '@/components/analyse/SkeletonBeside';
const SAMPLE_FPS = 15;
const MAX_SECONDS = 20;

type Shown = { url: string; frames: Landmark[][]; times: number[]; width: number; height: number };
type Stage = { s: 'ready' } | { s: 'reading'; pct: number } | { s: 'done'; outcome: FieldingOutcome; lesson: LessonSave | null; shown: Shown | null } | { s: 'error'; message: string };
type LessonSave = { saved: boolean; score?: number; passed?: boolean; next?: string | null; error?: string };

const card = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16 } as const;

function GuideDrawing({ type }: { type: FieldingType }) {
  // One calm vector drawing: the phone, the player side-on, the target or ball direction, with a gentle pulse.
  return (
    <svg viewBox="0 0 240 120" role="img" aria-label={FIELDING_GUIDES[type].angle} style={{ width: '100%', maxHeight: 130 }}>
      <rect x="10" y="40" width="26" height="44" rx="4" fill="none" stroke="#C6FF1A" strokeWidth="2" />
      <circle cx="23" cy="62" r="4" fill="#C6FF1A"><animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite" /></circle>
      <line x1="40" y1="62" x2="104" y2="62" stroke="#64748b" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="132" cy="38" r="9" fill="none" stroke="#fff" strokeWidth="2" />
      <path d="M132 47 V76 M132 58 L152 66 M132 58 L116 68 M132 76 L120 106 M132 76 L146 106" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
      <path d="M176 70 H222" stroke="#F0E2BE" strokeWidth="2" strokeLinecap="round"><animate attributeName="stroke-dasharray" values="0 60;46 14;0 60" dur="2.4s" repeatCount="indefinite" /></path>
      <circle cx="226" cy="70" r="5" fill="#F0E2BE" />
    </svg>
  );
}

export function FieldingAnalyseClient({ type, lessonId, backHref }: { type: FieldingType; lessonId: string | null; backHref: string }) {
  const guide = FIELDING_GUIDES[type];
  const [consentNeeded, setConsentNeeded] = useState<boolean | null>(null);
  const online = useOnline();
  const [stage, setStage] = useState<Stage>({ s: 'ready' });
  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // The clip kept for the result, and whether the page is still open: leaving stops the read and frees the clip
  const shownUrl = useRef<string | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (shownUrl.current) URL.revokeObjectURL(shownUrl.current);
      shownUrl.current = null;
    };
  }, []);

  useEffect(() => {
    fetch('/api/academy/v1/consent').then((r) => (r.ok ? r.json() : null)).then((j: { needed?: boolean } | null) => setConsentNeeded(j?.needed ?? false)).catch(() => setConsentNeeded(false));
  }, []);

  const read = useCallback(async (file: File) => {
    const video = videoRef.current;
    if (!video) return;
    setStage({ s: 'reading', pct: 0 });
    const url = URL.createObjectURL(file);
    let keep = false;
    let landmarker: RtmLandmarker | null = null;
    try {
      landmarker = await RtmLandmarker.create();
      video.src = url; video.muted = true; video.playsInline = true;
      await new Promise<void>((res, rej) => { video.onloadeddata = () => res(); video.onerror = () => rej(new Error('video')); });
      const duration = Math.min(video.duration || 0, MAX_SECONDS);
      const frames: Landmark[][] = []; const times: number[] = [];
      for (let t = 0; t < duration; t += 1 / SAMPLE_FPS) {
        if (!alive.current) return;                      // left the page: stop, and the clip is freed below
        await new Promise<void>((res) => { video.onseeked = () => res(); video.currentTime = t; });
        const r = await landmarker.detect(video);
        const pose = r.landmarks[0];
        if (pose) { frames.push(pose as Landmark[]); times.push(t); }
        setStage({ s: 'reading', pct: Math.round((t / Math.max(duration, 0.1)) * 100) });
      }
      landmarker.close();
      landmarker = null;
      const w = video.videoWidth || 1, h = video.videoHeight || 1;
      const outcome = analyseFielding(type, frames, w, h, times);
      let lesson: LessonSave | null = null;
      if (outcome.ok) {
        const res = await fetch('/api/analysis/save-result', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            analysis_type: type, result_json: { type, score: outcome.score, metrics: outcome.metrics, topFault: outcome.topFault },
            coaching_paragraph: outcome.topFault ? `${outcome.topFault.label} ${outcome.topFault.tip}` : null,
            ...(lessonId ? { lesson_id: lessonId, score: outcome.score, analysis: type } : {}),
          }),
        });
        const json = (await res.json().catch(() => null)) as { lesson?: LessonSave; error?: string; consent_required?: boolean } | null;
        if (res.status === 403 && json?.consent_required) { setConsentNeeded(true); setStage({ s: 'ready' }); return; }
        lesson = json?.lesson ?? null;
      }
      // The clip stays so the result can show it clean, with the skeleton on its own panel beside it
      keep = outcome.ok && frames.length > 0 && alive.current;
      shownUrl.current = keep ? url : null;
      setStage({ s: 'done', outcome, lesson, shown: keep ? { url, frames, times, width: w, height: h } : null });
    } catch (err) {
      const unavailable = err instanceof Error && err.message.includes(MODEL_UNAVAILABLE);
      setStage({ s: 'error', message: unavailable ? 'The body model could not be loaded. Check your connection and try again in a minute.' : 'We could not read that clip. Try a shorter clip, with your whole body in the frame.' });
    } finally {
      landmarker?.close();
      if (!keep) URL.revokeObjectURL(url);
    }
  }, [type, lessonId]);

  if (consentNeeded === null) return <p style={{ color: 'rgba(255,255,255,0.7)' }}>One moment.</p>;
  if (consentNeeded) return <ConsentForm onDone={() => setConsentNeeded(false)} notNowHref={backHref} />;

  return (
    <div style={{ display: 'grid', gap: 14, maxWidth: 640 }} data-analysis-type={type}>
      <Link href={backHref} style={{ color: '#fff' }}>Back</Link>
      <h2 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 24 }}>{FIELDING_LABELS[type]}</h2>
      {stage.s === 'ready' && (
        <section style={{ ...card, display: 'grid', gap: 10 }} aria-label="Camera angle guide" data-analysis-guide={type}>
          <GuideDrawing type={type} />
          <strong>{guide.title}</strong>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4, fontSize: 15, lineHeight: 1.45 }}>
            <li>{guide.angle}</li><li>{guide.distance}</li><li>{guide.height}</li>
          </ul>
          <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 4, fontSize: 15, lineHeight: 1.45 }}>{guide.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          {lessonId && <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Your score goes back to the lesson. {PASS_MARK} out of 100 passes.</p>}
          {!online && <p role="status" style={{ margin: 0, color: '#F0E2BE' }}>You are offline. Filming needs a connection to analyse. Your drill notes are still open in the lesson.</p>}
          <input ref={inputRef} type="file" accept="video/*" capture="environment" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void read(f); e.target.value = ''; }} />
          <button type="button" disabled={!online} onClick={() => inputRef.current?.click()}
            style={{ minHeight: 52, borderRadius: 12, border: 0, background: online ? '#C6FF1A' : 'rgba(255,255,255,0.2)', color: '#0A1024', fontWeight: 800, fontSize: 17 }}>Film or choose a clip</button>
        </section>
      )}
      <video ref={videoRef} playsInline muted style={{ display: stage.s === 'reading' ? 'block' : 'none', width: '100%', borderRadius: 12 }} />
      {stage.s === 'reading' && (
        <section style={card} role="status" aria-live="polite" data-analysis-state="processing">
          <strong>Reading your clip</strong>
          <p style={{ margin: '6px 0 10px', fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>You can leave. The lesson updates when it is ready.</p>
          <div style={{ height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' }}><div style={{ width: `${stage.pct}%`, height: '100%', background: '#C6FF1A', transition: 'width .3s' }} /></div>
        </section>
      )}
      {stage.s === 'error' && <section style={card} role="alert"><p style={{ margin: 0 }}>{stage.message}</p><button type="button" onClick={() => setStage({ s: 'ready' })} style={{ marginTop: 10, minHeight: 44, borderRadius: 12, border: 0, background: '#C6FF1A', fontWeight: 800 }}>Try again</button></section>}
      {stage.s === 'done' && <Result stage={stage} lessonId={lessonId} onRetry={() => { if (stage.shown) URL.revokeObjectURL(stage.shown.url); shownUrl.current = null; setStage({ s: 'ready' }); }} />}
      {stage.s === 'done' && stage.shown && <SkeletonBeside src={stage.shown.url} frames={stage.shown.frames} times={stage.shown.times} width={stage.shown.width} height={stage.shown.height} />}
    </div>
  );
}

function Result({ stage, lessonId, onRetry }: { stage: Extract<Stage, { s: 'done' }>; lessonId: string | null; onRetry: () => void }) {
  const { outcome, lesson } = stage;
  if (!outcome.ok) return (
    <section style={card} role="alert" data-analysis-state="problem">
      <p style={{ margin: 0 }}>{outcome.message}</p>
      <button type="button" onClick={onRetry} style={{ marginTop: 10, minHeight: 44, borderRadius: 12, border: 0, background: '#C6FF1A', fontWeight: 800 }}>Film again</button>
    </section>
  );
  const passed = outcome.score >= PASS_MARK;
  return (
    <section style={{ ...card, display: 'grid', gap: 12 }} data-analysis-state="result">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Glyph e={passed ? 'white-heavy-check-mark' : 'direct-hit'} size={36} />
        <div><div style={{ fontSize: 40, fontWeight: 800, lineHeight: 1 }}>{outcome.score}<span style={{ fontSize: 18, opacity: 0.7 }}> / 100</span></div>
          <div style={{ fontSize: 14, opacity: 0.85 }}>{passed ? 'Good. This clip passes.' : `Not yet. ${PASS_MARK} out of 100 passes.`}</div></div>
      </div>
      {outcome.topFault && <p style={{ margin: 0, fontSize: 15, lineHeight: 1.45 }}><strong>Your top fix.</strong> {outcome.topFault.label} {outcome.topFault.tip}</p>}
      <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 6 }}>
        {outcome.metrics.map((m) => (
          <li key={m.key} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 6 }}>
            <span>{m.label}</span><span>{m.score == null ? 'not clear' : `${m.score}`}</span>
          </li>
        ))}
      </ul>
      {lessonId && (
        <div style={{ display: 'grid', gap: 8 }}>
          {lesson?.saved === false && <p role="status" style={{ margin: 0, color: '#F0E2BE' }}>{lesson.error ?? 'Your score could not be added to the lesson.'}</p>}
          <Link href={`/academy/lesson/${lessonId}/done`} style={{ minHeight: 48, display: 'grid', placeItems: 'center', borderRadius: 12, background: '#C6FF1A', color: '#0A1024', textDecoration: 'none', fontWeight: 800 }}>Back to the lesson</Link>
        </div>
      )}
      <button type="button" onClick={onRetry} style={{ minHeight: 44, borderRadius: 12, border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', fontWeight: 700 }}>Film another</button>
    </section>
  );
}
