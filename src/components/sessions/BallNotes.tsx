'use client';

// Coach notes on one ball: the player's read-and-listen block, and the coach's record-or-type composer. V6, Lucide icons only.
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mic, Pause, Play, Square, MessageSquare } from 'lucide-react';
import { MAX_NOTE_CHARS, MAX_NOTE_SECONDS, mmss, type BallNote } from '@/lib/analysis/ball-notes';

const INK = '#0A1024';
const LIME = '#C6FF1A';
const CREAM = '#F0E2BE';
const TEAL = '#2DD4BF';
const HEADING = { fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800 } as const;
const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Inline player: play or pause, elapsed over total, progress bar. Reports the first play so the note can be marked heard. */
export function NoteAudio({ src, durationSec, onFirstPlay }: { src: string; durationSec: number | null; onFirstPlay?: () => void }) {
  const el = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [total, setTotal] = useState(durationSec ?? 0);
  const told = useRef(false);
  const toggle = () => { const a = el.current; if (!a) return; if (a.paused) void a.play().catch(() => setPlaying(false)); else a.pause(); };
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <audio ref={el} src={src} preload="metadata"
        onPlay={() => { setPlaying(true); if (!told.current) { told.current = true; onFirstPlay?.(); } }}
        onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setAt(0); }}
        onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d) && d > 0) setTotal(d); }} />
      <button type="button" onClick={toggle} aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        style={{ width: 44, height: 44, borderRadius: 999, border: 0, background: LIME, color: INK, display: 'grid', placeItems: 'center', cursor: 'pointer', flex: '0 0 auto' }}>
        {playing ? <Pause aria-hidden size={20} /> : <Play aria-hidden size={20} />}
      </button>
      <div style={{ flex: 1, display: 'grid', gap: 6 }}>
        <div role="progressbar" aria-label="Voice note progress" aria-valuemin={0} aria-valuemax={Math.round(total)} aria-valuenow={Math.round(at)} style={{ height: 6, borderRadius: 3, background: 'rgba(255,255,255,0.12)' }}>
          <div style={{ width: `${total > 0 ? Math.min(100, (at / total) * 100) : 0}%`, height: '100%', borderRadius: 3, background: TEAL }} />
        </div>
        <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', fontVariantNumeric: 'tabular-nums' }}>{mmss(at)} / {mmss(total)}</span>
      </div>
    </div>
  );
}

/** The coach's notes on this ball, as the player (marks heard on play or on view) or the coach reads them. */
export function CoachNotes({ notes, ballId, viewer }: { notes: BallNote[]; ballId: string; viewer: 'player' | 'coach' }) {
  const seen = useRef<Set<string>>(new Set());
  const mark = (id: string) => {
    if (viewer !== 'player' || seen.current.has(id)) return;
    seen.current.add(id);
    void fetch(`/api/balls/${ballId}/notes/${id}/read`, { method: 'PATCH' }).catch(() => undefined);
  };
  // A text-only note counts as read once it is on screen; a voice note once it is played.
  useEffect(() => {
    if (viewer !== 'player') return;
    for (const n of notes) if (!n.readAt && !n.audioUrl) mark(n.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes, viewer]);
  if (!notes.length) return null;
  return (
    <div aria-label="Coach note" data-coach-notes style={{ display: 'grid', gap: 10 }}>
      {notes.map((n) => (
        <article key={n.id} style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 12, background: INK, border: `1px solid ${TEAL}66` }}>
          <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: CREAM, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <MessageSquare aria-hidden size={16} color={TEAL} /> Coach note
            <span style={{ fontFamily: 'inherit', fontWeight: 400, fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>{n.coachName} · {when(n.at)}</span>
          </h3>
          {n.text && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: '#FFFFFF' }}>{n.text}</p>}
          {n.audioUrl && <NoteAudio src={n.audioUrl} durationSec={n.durationSec} onFirstPlay={() => mark(n.id)} />}
          {n.audioUrl === null && n.durationSec !== null && <p style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>The voice note is not available right now.</p>}
        </article>
      ))}
    </div>
  );
}

const RECORDER_TYPES = ['audio/webm', 'audio/mp4', 'audio/mpeg'];
const pickType = (): string | null => {
  if (typeof MediaRecorder === 'undefined') return null;
  return RECORDER_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
};

/** Coach composer: record up to 60 seconds, add a few words, save. Falls back to text only without a microphone. */
export function NoteComposer({ ballId, ballNumber }: { ballId: string; ballNumber: number }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'recording' | 'saving'>('idle');
  const [secs, setSecs] = useState(0);
  const [clip, setClip] = useState<{ blob: Blob; seconds: number; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [micOff, setMicOff] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const started = useRef(0);

  const stopTracks = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; if (timer.current) clearInterval(timer.current); timer.current = null; };
  useEffect(() => () => { stopTracks(); if (clip) URL.revokeObjectURL(clip.url); }, [clip]);

  const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && pickType() !== null;

  async function start() {
    setError(null);
    const type = pickType();
    if (!type || !navigator.mediaDevices?.getUserMedia) { setMicOff(true); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = s;
      const r = new MediaRecorder(s, { mimeType: type });
      chunks.current = [];
      r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
      r.onstop = () => {
        const seconds = Math.min(MAX_NOTE_SECONDS, Math.max(1, Math.round((Date.now() - started.current) / 1000)));
        const blob = new Blob(chunks.current, { type });
        stopTracks();
        setClip({ blob, seconds, url: URL.createObjectURL(blob) });
        setState('idle');
      };
      rec.current = r;
      started.current = Date.now();
      r.start();
      setSecs(0);
      setState('recording');
      timer.current = setInterval(() => {
        const n = Math.round((Date.now() - started.current) / 1000);
        setSecs(n);
        if (n >= MAX_NOTE_SECONDS) rec.current?.stop();
      }, 250);
    } catch {
      stopTracks();
      setMicOff(true);
      setState('idle');
    }
  }
  const stop = () => rec.current?.stop();

  async function save() {
    if (!clip && !text.trim()) { setError('Add a voice note or write a few words.'); return; }
    setState('saving'); setError(null);
    const form = new FormData();
    if (text.trim()) form.set('text', text.trim());
    if (clip) { form.set('audio', new File([clip.blob], 'note', { type: clip.blob.type.split(';')[0] })); form.set('durationSec', String(clip.seconds)); }
    try {
      const res = await fetch(`/api/balls/${ballId}/notes`, { method: 'POST', body: form });
      if (!res.ok) { const j = await res.json().catch(() => ({})) as { error?: string }; setError(j.error ?? 'Could not save the note.'); setState('idle'); return; }
      setText(''); setClip(null); setSecs(0); setState('idle');
      router.refresh();
    } catch { setError('Could not save the note. Check your connection.'); setState('idle'); }
  }

  const recording = state === 'recording';
  return (
    <div data-note-composer style={{ display: 'grid', gap: 10, padding: 14, borderRadius: 12, background: INK, border: '1px solid rgba(255,255,255,0.12)' }}>
      <h3 style={{ ...HEADING, margin: 0, fontSize: 15, color: CREAM }}>Add voice or text note for ball {ballNumber}</h3>
      {(supported || !micOff) && !clip && (
        <button type="button" onClick={recording ? stop : start} disabled={state === 'saving'} aria-label={recording ? 'Stop recording' : 'Record a voice note'}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 999, border: `1px solid ${recording ? '#F8509A' : TEAL}`, background: 'transparent', color: recording ? '#F8509A' : TEAL, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
          {recording ? <Square aria-hidden size={18} /> : <Mic aria-hidden size={18} />}
          {recording ? `Stop  ${mmss(secs)} / ${mmss(MAX_NOTE_SECONDS)}` : 'Record voice note'}
        </button>
      )}
      {clip && (
        <div style={{ display: 'grid', gap: 8 }}>
          <NoteAudio src={clip.url} durationSec={clip.seconds} />
          <button type="button" onClick={() => setClip(null)} style={{ justifySelf: 'start', minHeight: 44, background: 'none', border: 0, color: CREAM, textDecoration: 'underline', cursor: 'pointer', fontSize: 14 }}>Record again</button>
        </div>
      )}
      {micOff && <p role="status" style={{ margin: 0, fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>Voice notes need microphone access. You can still send a text note.</p>}
      <label style={{ display: 'grid', gap: 6, fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.78)' }}>
        Text note (optional)
        <textarea value={text} onChange={(e) => setText(e.target.value.slice(0, MAX_NOTE_CHARS))} maxLength={MAX_NOTE_CHARS} rows={2} placeholder="One clear thing to try"
          style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: '#121A36', color: '#FFFFFF', fontSize: 15, fontFamily: 'inherit', resize: 'vertical' }} />
        <span style={{ justifySelf: 'end', fontWeight: 400, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{text.length}/{MAX_NOTE_CHARS}</span>
      </label>
      {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#F8509A' }}>{error}</p>}
      <button type="button" onClick={save} disabled={state !== 'idle' || recording}
        style={{ minHeight: 48, borderRadius: 999, border: 0, background: LIME, color: INK, fontWeight: 800, fontSize: 16, cursor: 'pointer', opacity: state === 'saving' ? 0.6 : 1 }}>
        {state === 'saving' ? 'Saving' : 'Save note'}
      </button>
    </div>
  );
}
