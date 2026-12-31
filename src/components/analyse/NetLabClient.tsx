'use client';

import { useUploadConsent } from '@/components/safeguarding/UploadConsentGate';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Crosshair, Upload, Video } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import {
  CAMERA_LABEL, CLIP_BYTES, NET_LAB_BUCKET, OVER_LABEL, clipType,
  type CameraEnd, type Hand, type NetLabBall, type NetLabSession, type OverChoice, type RunValue, type SessionSummary,
} from '@/lib/net-lab/model';
import { NetLabReview } from '@/components/analyse/NetLabReview';

type Step = 'setup' | 'record' | 'review';

async function call<T>(path: string, method = 'GET', body?: unknown, extra: Record<string, string> = {}): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json', ...extra } : extra,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null) as { error?: string } | null;
  if (!res.ok) throw new Error(json?.error ?? 'That did not work.');
  return json as T;
}

/** `fixture` is for the design preview only: it skips the network call so a fixture is not shown an authorisation error. */
export function NetLabClient({ fixture = false }: { fixture?: boolean } = {}) {
  // Nothing is recorded, chosen or uploaded until the safeguarding consent is recorded on the server
  const consent = useUploadConsent('netlab');
  const [step, setStep] = useState<Step>('setup');
  const [overs, setOvers] = useState<OverChoice>('1');
  const [hand, setHand] = useState<Hand>('RHB');
  const [cameraEnd, setCameraEnd] = useState<CameraEnd>('bowler');
  const [past, setPast] = useState<SessionSummary[]>([]);
  const [session, setSession] = useState<NetLabSession | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [clip, setClip] = useState<{ blob: Blob; url: string; contentType: string } | null>(null);
  const pollStarted = useRef<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [armed, setArmed] = useState<'session' | 'ball' | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const loadPast = useCallback(async () => {
    const data = await call<{ sessions: SessionSummary[] }>('/api/net-lab/sessions');
    setPast(data.sessions);
    return data.sessions;
  }, []);

  const openSession = useCallback(async (id: string) => {
    const data = await call<{ session: NetLabSession }>(`/api/net-lab/sessions/${id}`);
    setSession(data.session);
    setSelected((current) => current && data.session.balls.some((ball) => ball.id === current) ? current : data.session.balls[data.session.balls.length - 1]?.id ?? null);
    setStep((current) => {
      if (current === 'setup') return data.session.balls.length === 0 ? 'record' : 'review';
      return current;
    });
    setError(null);
  }, []);

  useEffect(() => {
    if (fixture) return;
    let live = true;
    call<{ sessions: SessionSummary[] }>('/api/net-lab/sessions').then((data) => {
      if (live) setPast(data.sessions);
    }).catch((err: unknown) => {
      if (live) setError(err instanceof Error ? err.message : 'Could not load Net Lab.');
    });
    return () => { live = false; };
  }, [fixture]);

  useEffect(() => {
    if (!session) return;
    const waiting = session.balls.some((ball) => ball.state === 'processing');
    if (!waiting) { pollStarted.current = null; return; }
    if (pollStarted.current == null) pollStarted.current = Date.now();
    if (Date.now() - pollStarted.current > 120_000) {
      setError('This ball is taking too long to read. You can set the runs, or try again.');
      return;
    }
    const timer = window.setTimeout(() => {
      openSession(session.id).catch(() => setError('Could not refresh this ball. Try again.'));
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [session, openSession]);

  useEffect(() => () => {
    if (clip?.url) URL.revokeObjectURL(clip.url);
    recorder.current?.stream.getTracks().forEach((track) => track.stop());
  }, [clip]);

  const start = async () => {
    setBusy('Starting');
    setError(null);
    try {
      const data = await call<{ session: NetLabSession }>('/api/net-lab/sessions', 'POST', { overs, handedness: hand, cameraEnd }, consent.getHeaders());
      setSession(data.session);
      setSelected(null);
      setClip(null);
      setStep('record');
      await loadPast();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start.');
    } finally {
      setBusy(null);
    }
  };

  const takeFile = (file: File | null) => {
    if (!file) return;
    const contentType = clipType(file.type) ?? 'video/mp4';
    if (file.size > CLIP_BYTES) {
      setError('That clip is too long. Film one delivery.');
      return;
    }
    if (clip?.url) URL.revokeObjectURL(clip.url);
    setClip({ blob: file, url: URL.createObjectURL(file), contentType });
    setError(null);
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      const preview = videoRef.current;
      if (preview) preview.srcObject = stream;
      const contentType = typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4';
      const media = new MediaRecorder(stream, { mimeType: contentType });
      const chunks: Blob[] = [];
      media.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      media.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (preview) preview.srcObject = null;
        const blob = new Blob(chunks, { type: contentType });
        if (clip?.url) URL.revokeObjectURL(clip.url);
        setClip({ blob, url: URL.createObjectURL(blob), contentType });
        setRecording(false);
      };
      recorder.current = media;
      media.start();
      setRecording(true);
      window.setTimeout(() => { if (media.state === 'recording') media.stop(); }, 20000);
    } catch {
      setError('The camera is not available. Choose a clip instead.');
    }
  };

  const stopRecording = () => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  };

  const saveClip = async () => {
    if (!session || !clip) return;
    setBusy('Uploading');
    setError(null);
    let ballId = '';
    try {
      const prep = await call<{ ballId: string; path: string; token: string }>(`/api/net-lab/sessions/${session.id}/balls`, 'POST', { contentType: clip.contentType }, consent.getHeaders());
      ballId = prep.ballId;
      const supabase = createClient();
      const uploaded = await supabase.storage.from(NET_LAB_BUCKET).uploadToSignedUrl(prep.path, prep.token, clip.blob, { contentType: clip.contentType });
      if (uploaded.error) throw new Error(uploaded.error.message);
      setBusy('Reading');
      await call(`/api/net-lab/balls/${prep.ballId}/analyse`, 'POST', undefined, consent.getHeaders());
      URL.revokeObjectURL(clip.url);
      setClip(null);
      await openSession(session.id);
      setStep('review');
    } catch (err) {
      if (ballId) await call(`/api/net-lab/balls/${ballId}`, 'DELETE').catch(() => null);
      setError(err instanceof Error ? err.message : 'Could not save the ball.');
    } finally {
      setBusy(null);
    }
  };

  const mark = async (ball: NetLabBall, patch: { runs?: RunValue; wicket?: boolean }) => {
    setError(null);
    try {
      await call<{ ball: NetLabBall }>(`/api/net-lab/balls/${ball.id}`, 'PATCH', patch);
      if (session) await openSession(session.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update the ball.');
    }
  };

  const remove = async (kind: 'session' | 'ball') => {
    if (armed !== kind) {
      setArmed(kind);
      window.setTimeout(() => setArmed((value) => value === kind ? null : value), 4000);
      return;
    }
    if (!session) return;
    setArmed(null);
    setBusy('Deleting');
    try {
      if (kind === 'session') {
        await call(`/api/net-lab/sessions/${session.id}`, 'DELETE');
        setSession(null);
        setStep('setup');
        await loadPast();
      } else if (selected) {
        await call(`/api/net-lab/balls/${selected}`, 'DELETE');
        await openSession(session.id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete.');
    } finally {
      setBusy(null);
    }
  };

  const nextLabel = session ? nextBallLabel(session.balls.length) : '1.1';

  return (
    <section className="v8-studio" style={{ display: 'grid', gap: 16 }}>
      {consent.gate}
      <header>
        <h2 style={title}><Crosshair size={18} color="#C6FF1A" aria-hidden /> Net Lab</h2>
        <p style={quiet}>One delivery at a time. The scorecard, pitch map and wagon wheel are a simulation.</p>
      </header>

      {error && <p role="alert" style={alert}>{error}</p>}

      {step === 'setup' && (
        <div style={card}>
          <Field label="Overs">
            <Chips value={overs} onChange={setOvers} options={[
              ['1', '1 over'], ['3', '3 overs'], ['5', '5 overs'], ['open', 'Open'],
            ]} />
            {overs === 'open' && <p style={quiet}>Open runs for up to 30 minutes.</p>}
          </Field>
          <Field label="Batter">
            <Chips value={hand} onChange={setHand} options={[['RHB', 'RHB'], ['LHB', 'LHB']]} />
          </Field>
          <Field label="Camera">
            <Chips value={cameraEnd} onChange={setCameraEnd} options={[['bowler', 'Behind bowler'], ['batter', 'Behind batter']]} />
            {cameraEnd === 'bowler' && <p style={quiet}>Behind bowler is the recommended view.</p>}
          </Field>
          <button type="button" onClick={() => consent.run(() => void start())} disabled={!!busy} style={primary}>Start session</button>
          {past.length > 0 && (
            <ul style={list}>
              {past.map((item) => (
                <li key={item.id} style={row}>
                  <span>{OVER_LABEL[item.overs]} · {item.handedness} · {item.balls} balls · {item.runs} runs</span>
                  <button type="button" style={textBtn} onClick={() => openSession(item.id).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Could not open it.'))}>Open</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {step === 'record' && session && (
        <div style={card}>
          <p style={kicker}>{OVER_LABEL[session.overs]} · {session.handedness} · {CAMERA_LABEL[session.cameraEnd]}</p>
          <h3 style={sub}>Ball {nextLabel}</h3>
          <video ref={videoRef} playsInline muted autoPlay style={{ ...preview, display: recording ? 'block' : 'none' }} />
          {clip && !recording && <video src={clip.url} controls playsInline style={preview} />}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {!recording && <button type="button" onClick={() => consent.run(() => void startRecording())} disabled={!!busy || session.full} style={primary}><Video size={16} aria-hidden /> Record</button>}
            {recording && <button type="button" onClick={stopRecording} style={primary}>Stop</button>}
            <button type="button" onClick={() => consent.run(() => fileRef.current?.click())} disabled={!!busy || recording || session.full} style={quietBtn}><Upload size={16} aria-hidden /> Choose a clip</button>
            <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(event) => { takeFile(event.target.files?.[0] ?? null); event.target.value = ''; }} />
          </div>
          {session.fullReason && <p style={quiet}>{session.fullReason}</p>}
          {clip && !recording && <button type="button" onClick={saveClip} disabled={!!busy} style={primary}>{busy ?? 'Save this ball'}</button>}
          <button type="button" style={textBtn} onClick={() => setStep(session.balls.length ? 'review' : 'setup')}>Back</button>
        </div>
      )}

      {step === 'review' && session && (
        <NetLabReview
          session={session}
          selected={selected}
          onSelect={setSelected}
          onRuns={(ball, runs) => mark(ball, { runs })}
          onWicket={(ball) => mark(ball, { wicket: !ball.wicket })}
          onRecordNext={() => { setClip(null); setStep('record'); }}
          onSessions={() => setStep('setup')}
          onRemove={remove}
          armed={armed}
        />
      )}
    </section>
  );
}

function nextBallLabel(count: number) {
  const over = Math.floor(count / 6) + 1;
  return `${over}.${(count % 6) + 1}`;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div style={{ display: 'grid', gap: 8 }}><p style={kicker}>{label}</p>{children}</div>;
}

function Chips<T extends string>({ value, onChange, options }: { value: T; onChange: (value: T) => void; options: Array<[T, string]> }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([key, label]) => {
        const on = key === value;
        return (
          <button key={key} type="button" onClick={() => onChange(key)} aria-pressed={on} style={{ ...chip, borderColor: on ? '#C6FF1A' : 'rgba(255,255,255,0.12)', color: on ? '#C6FF1A' : 'rgba(232,237,245,0.8)', background: on ? 'rgba(198,255,26,0.12)' : 'transparent' }}>
            {label}
          </button>
        );
      })}
    </div>
  );
}

const title: CSSProperties = { display: 'flex', alignItems: 'center', gap: 8, margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 22, color: '#fff' };
const sub: CSSProperties = { margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: 16, color: '#fff' };
const quiet: CSSProperties = { margin: 0, color: 'rgba(232,237,245,0.72)', fontSize: 13, fontFamily: "'Inter', sans-serif", lineHeight: 1.45 };
const kicker: CSSProperties = { margin: 0, fontSize: 12, letterSpacing: '0.04em', textTransform: 'uppercase', color: 'rgba(232,237,245,0.72)', fontFamily: "'Inter', sans-serif" };
const card: CSSProperties = { display: 'grid', gap: 14, background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, padding: 16 };
const primary: CSSProperties = { minHeight: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '10px 16px', borderRadius: 8, border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 700, cursor: 'pointer' };
const quietBtn: CSSProperties = { ...primary, background: 'transparent', color: '#E8EDF5', border: '1px solid rgba(255,255,255,0.16)' };
const textBtn: CSSProperties = { minHeight: 44, background: 'none', border: 'none', color: '#C6FF1A', fontWeight: 700, cursor: 'pointer', padding: '8px 0' };
const chip: CSSProperties = { minHeight: 44, padding: '8px 14px', borderRadius: 8, border: '1px solid', fontWeight: 600, cursor: 'pointer', fontFamily: "'Inter', sans-serif" };
const preview: CSSProperties = { width: '100%', maxHeight: 280, borderRadius: 12, background: '#0A1024' };
const list: CSSProperties = { listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 };
const row: CSSProperties = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, color: '#E8EDF5', fontSize: 14 };
const alert: CSSProperties = { margin: 0, color: '#F87171', fontSize: 14 };
