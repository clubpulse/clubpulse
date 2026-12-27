'use client';

// One ball, replayed from its own clip with clean overlays. The video is the clip. The canvas over it draws the ball path and the bat path.
// The body is never drawn on the video: it is a skeleton on its own panel beside it, from the keypoints the pose service read in the background and stored for this ball. No generic figure, no made-up pose: where something is not clear,
// the overlay is hidden and the screen says so. Controls: play, pause, scrub, 0.25x, 0.5x, 1x, one frame either way, and a jump to impact.
import { LowerThird } from '@/components/analyse/LowerThird';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BALL_GATE, BALL_MAX_GAP_S, BAT_NOT_CLEAR, ballMarkers } from '@/lib/net-lab/replay/confidence';
import { batTrail, readBat } from '@/lib/net-lab/replay/bat';
import { ballLine, containRect, lineUpTo, poseAt, sampleAt, stepTime } from '@/lib/net-lab/replay/geometry';
import { impactMeasures } from '@/lib/net-lab/replay/measures';
import { pitchPath } from '@/lib/net-lab/replay/pitch';
import { OVERLAY_KEYS, OVERLAY_LABEL, REPLAY_SPEEDS, type OverlayKey, type ReplaySpeed } from '@/lib/net-lab/replay/types';
import type { CameraEnd, Hand } from '@/lib/net-lab/model';
import { drawBallHead, drawBallRuns, drawBat, drawBody, drawMarkers } from './draw';
import { BallPathIcon, BatPathIcon, BodyIcon, ImpactIcon, PauseIcon, PlayIcon, StepBackIcon, StepForwardIcon } from './ReplayIcons';
import { PitchPanel, type PitchPanelHandle } from './PitchPanel';
import type { ClipPose } from '@/lib/net-lab/replay/clip-pose';
import { useReplayAnalysis, type ReplayPreset } from './useReplayAnalysis';
import { usePoseState, type PoseState } from './usePoseState';

const ICON: Record<OverlayKey, () => React.JSX.Element> = { ball: BallPathIcon, bat: BatPathIcon, body: BodyIcon };
const pill = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-colors duration-150';
const fmt = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`;

export function ClipReplay({ ballId, clipUrl, hand, cameraEnd, title, pose = null, poseState, canReadBody = false, preset, releaseKph = null }: { ballId: string; clipUrl: string; hand: Hand; cameraEnd: CameraEnd; title?: string; pose?: ClipPose | null; poseState?: PoseState; canReadBody?: boolean; preset?: ReplayPreset ; releaseKph?: number | null}) {
  const body = usePoseState(ballId, { state: poseState ?? (pose ? 'ready' : 'none'), pose }, canReadBody, !!preset);
  const rs = useReplayAnalysis(ballId, clipUrl, body.pose, preset);
  const a = rs.analysis;
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const bodyCanvas = useRef<HTMLCanvasElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const pitchRef = useRef<PitchPanelHandle>(null);
  const [on, setOn] = useState<Record<OverlayKey, boolean>>({ ball: true, bat: true, body: true });
  const onRef = useRef(on);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<ReplaySpeed>(1);

  // everything below is worked out once per ball, so a frame only picks how much to draw
  const prep = useMemo(() => {
    if (!a) return null;
    const line = ballLine(a.ball, BALL_GATE, BALL_MAX_GAP_S);
    const markers = ballMarkers(a.ball, a.events);
    const bat = readBat(a.pose, a.events.impactT, a.width, a.height);
    const measures = impactMeasures({ pose: a.pose, ball: a.ball, impactT: a.events.impactT, view: a.view, hand, w: a.width, h: a.height });
    const path = pitchPath(a.world, a.ball, a.events, cameraEnd);
    return { line, markers, bat, measures, path };
  }, [a, hand, cameraEnd]);

  // the skeleton, on its own panel with the clip's own proportions: beside the video, never over it
  const drawBodyPanel = useCallback((t: number) => {
    const cv = bodyCanvas.current;
    if (!cv) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = cv.clientWidth, ch = cv.clientHeight;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    if (!a || !onRef.current.body) return;
    const lm = poseAt(a.pose, t);
    if (lm) drawBody(ctx, lm, containRect(a.width, a.height, cw, ch), Math.max(0.8, containRect(a.width, a.height, cw, ch).h / 540));
  }, [a]);

  const draw = useCallback(() => {
    const v = video.current, cv = canvas.current;
    if (!v || !cv) return;
    const t = v.currentTime;
    if (range.current && document.activeElement !== range.current) range.current.value = String(t);
    if (clock.current) clock.current.textContent = fmt(t);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = cv.clientWidth, ch = cv.clientHeight;
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    pitchRef.current?.draw(t);
    drawBodyPanel(t);
    if (!a || !prep) return;
    const rect = containRect(a.width, a.height, cw, ch);
    const unit = Math.max(0.8, rect.h / 540);
    const o = onRef.current;
    if (o.bat && prep.bat.ok) {
      const lines = prep.bat.lines;
      const here = sampleAt(lines, t, (p, q, k) => ({ ...p, hands: { x: p.hands.x + (q.hands.x - p.hands.x) * k, y: p.hands.y + (q.hands.y - p.hands.y) * k }, tip: { x: p.tip.x + (q.tip.x - p.tip.x) * k, y: p.tip.y + (q.tip.y - p.tip.y) * k }, conf: Math.min(p.conf, q.conf), faceEnd: p.faceEnd && q.faceEnd, t }), 0.06);
      drawBat(ctx, batTrail(lines, t), here, rect, unit);
    }
    if (o.ball && prep.line) {
      drawBallRuns(ctx, lineUpTo(prep.line, t), rect, unit);
      drawMarkers(ctx, prep.markers, t, rect, unit);
      const head = sampleAt(a.ball, t, (p, q, k) => ({ t, x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, conf: Math.min(p.conf, q.conf) }), 0.04);
      if (head && head.t >= a.ball[0].t) drawBallHead(ctx, head, head.conf >= BALL_GATE, rect, unit);
    }
  }, [a, prep, drawBodyPanel]);

  // while playing, draw every display frame; while paused, draw when the picture changes
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    let raf = 0;
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; draw(); };
    const go = () => { setPlaying(true); if (!raf) raf = requestAnimationFrame(loop); };
    const halt = () => { setPlaying(false); stop(); };
    v.addEventListener('play', go); v.addEventListener('pause', halt); v.addEventListener('ended', halt);
    v.addEventListener('seeked', draw); v.addEventListener('loadeddata', draw);
    window.addEventListener('resize', draw);
    draw();
    return () => { cancelAnimationFrame(raf); v.removeEventListener('play', go); v.removeEventListener('pause', halt); v.removeEventListener('ended', halt); v.removeEventListener('seeked', draw); v.removeEventListener('loadeddata', draw); window.removeEventListener('resize', draw); };
  }, [draw]);

  const duration = a?.duration ?? 0;
  const fps = a?.fps ?? 30;
  const seek = (t: number) => { const v = video.current; if (!v) return; v.currentTime = Math.min(Math.max(0, t), Math.max(0, (v.duration || duration) - 1e-3)); };
  const toggle = () => { const v = video.current; if (!v) return; if (v.paused) void v.play().catch(() => undefined); else v.pause(); };
  const step = (dir: 1 | -1) => { const v = video.current; if (!v) return; v.pause(); seek(stepTime(v.currentTime, dir, fps, v.duration || duration)); };
  // a clip link that has run out: ask for a new one and carry on from the same moment
  const resume = useRef<{ t: number; play: boolean } | null>(null);
  const recover = async (play: boolean) => {
    const v = video.current;
    if (!v || resume.current) return;
    resume.current = { t: v.currentTime, play: play || !v.paused };
    v.pause();
    if (!(await rs.refresh())) resume.current = null;
  };
  const impact = a?.events.impactT ?? null;
  const jump = () => { if (impact == null) return; video.current?.pause(); seek(impact); };
  const flip = (k: OverlayKey) => { const next = { ...onRef.current, [k]: !onRef.current[k] }; onRef.current = next; setOn(next); draw(); };
  const pick = (s: ReplaySpeed) => { setSpeed(s); if (video.current) video.current.playbackRate = s; };
  useEffect(() => { if (video.current) video.current.playbackRate = speed; }, [speed, rs.src]);

  const notes: string[] = [];
  if (a && prep) {
    if (on.ball && !prep.line) notes.push('Ball not clear in this clip');
    if (on.bat && !prep.bat.ok) notes.push(BAT_NOT_CLEAR);
    if (body.state === 'ready' && rs.poseOk && on.body && a.pose.length === 0) notes.push('Body not clear in this clip');
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement && e.target.type === 'range') return;
    if (e.key === ' ') { e.preventDefault(); toggle(); } else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'ArrowRight') step(1); else if (e.key.toLowerCase() === 'i') jump();
  };

  return (
    <section aria-label={title ?? 'Replay of this ball'} onKeyDown={onKey} className="space-y-3 text-white">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-3">
          <div className="relative overflow-hidden rounded-xl bg-black ring-1 ring-white/10" style={{ aspectRatio: a ? `${a.width} / ${a.height}` : '16 / 9', maxHeight: '70dvh' }}>
            {rs.src && <video ref={video} src={rs.src} playsInline muted preload="auto" className="absolute inset-0 h-full w-full object-contain" onLoadedMetadata={(e) => { const v = e.currentTarget; v.playbackRate = speed; const r = resume.current; if (r) { resume.current = null; v.currentTime = Math.min(r.t, Math.max(0, (v.duration || r.t) - 1e-3)); if (r.play) void v.play().catch(() => undefined); } }} onError={() => void recover(false)} onPlay={() => { if (rs.linkStale()) void recover(true); }} />}
            <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
            {rs.phase === 'ready' && <LowerThird releaseKph={releaseKph} />}
            {rs.phase !== 'ready' && rs.phase !== 'error' && (
              <div role="status" className="absolute inset-x-3 bottom-3 rounded-2xl bg-[#0A1024]/90 p-3 ring-1 ring-white/10">
                <p className="text-sm font-semibold">{rs.phase === 'loading' ? 'Getting your clip' : 'Reading your clip'}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#121A36]"><div className="h-full rounded-full bg-[#C6FF1A] transition-[width] duration-200" style={{ width: `${Math.round(Math.max(0.05, rs.progress) * 100)}%` }} /></div>
              </div>
            )}
            {rs.phase === 'error' && <p role="alert" className="absolute inset-x-3 bottom-3 rounded-2xl bg-[#0A1024]/90 p-3 text-sm text-[#F8509A]">{rs.error}</p>}
          </div>

          <div className="flex items-center gap-2 rounded-full bg-[#0F1730] px-2 py-1 ring-1 ring-white/10">
            <button type="button" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'} className={`${pill} min-w-[44px] bg-[#C6FF1A] px-3 text-[#0A1024]`}>{playing ? <PauseIcon key="p" /> : <PlayIcon key="g" />}</button>
            <button type="button" onClick={() => step(-1)} aria-label="Back one frame" className={`${pill} bg-[#121A36] px-3`}><StepBackIcon /></button>
            <button type="button" onClick={() => step(1)} aria-label="Forward one frame" className={`${pill} bg-[#121A36] px-3`}><StepForwardIcon /></button>
            <input ref={range} type="range" aria-label="Scrub the clip" min={0} max={duration || 1} step="any" defaultValue={0} onInput={(e) => seek(Number(e.currentTarget.value))} className="mx-1 h-8 min-w-0 flex-1 accent-[#C6FF1A]" />
            <span ref={clock} className="w-14 text-right text-xs tabular-nums text-[#8A93B2]">0:00.00</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Speed" className="flex gap-1 rounded-full bg-[#0F1730] p-1 ring-1 ring-white/10">
              {REPLAY_SPEEDS.map((s) => <button key={s} type="button" aria-pressed={speed === s} onClick={() => pick(s)} className={`${pill} min-w-[56px] px-3 ${speed === s ? 'bg-[#C6FF1A] text-[#0A1024]' : 'text-white'}`}>{s}x</button>)}
            </div>
            <button type="button" onClick={jump} disabled={impact == null} title={impact == null ? 'No impact found in this clip' : a?.events.impactKind === 'ball' ? 'Jump to ball on bat' : 'Jump to impact (estimated)'} className={`${pill} ring-1 ring-white/25 ${impact == null ? 'opacity-40' : 'bg-[#121A36]'}`}><ImpactIcon />Impact</button>
            <div role="group" aria-label="Overlays" className="flex w-full flex-wrap gap-1 sm:ml-auto sm:w-auto">
              {OVERLAY_KEYS.map((k) => { const Icon = ICON[k]; return (
                <button key={k} type="button" aria-pressed={on[k]} disabled={k === 'body' && !rs.poseOk} onClick={() => flip(k)} className={`${pill} ${k === 'body' && !rs.poseOk ? 'bg-[#121A36] text-[#8A93B2] opacity-60' : on[k] ? 'bg-[#C6FF1A] text-[#0A1024]' : 'bg-[#121A36] text-white'}`}><Icon />{OVERLAY_LABEL[k]}</button>
              ); })}
            </div>
          </div>
          {notes.length > 0 && <ul aria-label="What is not clear" className="flex flex-wrap gap-2">{notes.map((n) => <li key={n} role="note" className="rounded-full bg-[#0F1730] px-3 py-1 text-xs font-semibold text-[#F0E2BE] ring-1 ring-white/10">{n}</li>)}</ul>}
        </div>

        <div className="min-w-0 space-y-3">
          <section aria-label="Body" className="rounded-2xl bg-[#121A36] p-3">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A93B2]">Body</h3>
            <div className="relative overflow-hidden rounded-xl bg-[#0F1730]" style={{ aspectRatio: a ? `${a.width} / ${a.height}` : '16 / 9', maxHeight: '32dvh' }}>
              <canvas ref={bodyCanvas} role="img" aria-label="Skeleton of the batter, drawn beside the clip" className="absolute inset-0 h-full w-full" />
              {(body.state !== 'ready' || !rs.poseOk) && (
                <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 text-center">
                  <p className="text-sm font-semibold text-[#E7EBF8]">{body.state === 'reading' ? 'Reading body...' : body.state === 'ready' ? 'Body not clear in this clip' : 'Body overlay not available for this ball'}</p>
                  {body.state === 'reading' && <p className="text-xs text-[#8A93B2]">This can take a few minutes. You can keep watching.</p>}
                  {(body.state === 'failed' || body.state === 'none') && body.retry && <button type="button" onClick={body.retry} className={`${pill} bg-[#121A36] text-white ring-1 ring-white/25`}>Read body again</button>}
                </div>
              )}
            </div>
          </section>
          <section aria-label="At impact" className="rounded-2xl bg-[#121A36] p-3">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A93B2]">At impact</h3>
            {impact == null && a && <p className="mb-2 text-xs text-[#8A93B2]">No impact found in this clip.</p>}
            {impact != null && a?.events.impactKind !== 'ball' && <p className="mb-2 text-xs text-[#8A93B2]">Impact is estimated from the swing and the ball&apos;s turn. The ball touching the bat was not seen.</p>}
            <dl className="grid gap-2">
              {(prep?.measures ?? []).map((m) => (
                <div key={m.key} className="rounded-xl bg-[#0F1730] p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A93B2]">{m.label}</dt>
                  <dd className={`mt-1 ${m.ok ? 'text-xl font-extrabold' : 'text-sm text-[#8A93B2]'}`}>{m.value}{m.ok && m.detail && <span className="mt-0.5 block text-xs font-normal text-[#E7EBF8]">{m.detail}</span>}</dd>
                </div>
              ))}
              {!prep && <p className="text-sm text-[#8A93B2]">Reading your clip.</p>}
            </dl>
          </section>
          <PitchPanel ref={pitchRef} path={prep?.path ?? null} />
        </div>
      </div>
    </section>
  );
}
