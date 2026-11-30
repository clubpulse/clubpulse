'use client';

import { useEffect, useRef, useState } from 'react';
import type { ActionChangeResult } from '@/lib/action-change/compare';
import type { BaselineState } from '@/lib/action-change/store';
import { BASELINE_MAX_CLIPS, BASELINE_MIN_CLIPS, type PoseClip } from '@/lib/action-change/types';
import { WhatChangedCard } from './WhatChangedCard';

type Props = {
  /** The 3D estimate of the clip on screen. */
  pose: PoseClip;
  onSeek?: (time: number) => void;
};

async function call<T>(url: string, init?: RequestInit): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, init);
    const json = await res.json().catch(() => ({}));
    return res.ok ? { ok: true, data: json as T } : { ok: false, error: typeof json.error === 'string' ? json.error : 'Something went wrong.' };
  } catch {
    return { ok: false, error: 'Could not reach the server.' };
  }
}

const json = (body: unknown): RequestInit => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Mark clips as a baseline, then compare a new clip with it. Shown only when the action-change flag is on. */
export function ActionChangePanel({ pose, onSeek }: Props) {
  const [baseline, setBaseline] = useState<BaselineState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ActionChangeResult | null>(null);
  const [markedClipId, setMarkedClipId] = useState<string | null>(null);
  const [shown, setShown] = useState(pose);
  // A load that started before a save must not put the old list back and re-enable Mark.
  const applied = useRef(0);
  if (shown !== pose) {
    setShown(pose);
    setMarkedClipId(null);
  }

  useEffect(() => {
    let live = true;
    const seen = applied.current;
    call<{ baseline: BaselineState | null }>(`/api/analysis/action-baseline?hand=${pose.hand}`).then((res) => {
      if (live && res.ok && applied.current === seen) setBaseline(res.data.baseline);
    });
    return () => { live = false; };
  }, [pose.hand]);

  async function mark() {
    setBusy(true); setMessage(null);
    const known = new Set(baseline?.clips.map((clip) => clip.id) ?? []);
    const res = await call<{ baseline: BaselineState }>('/api/analysis/action-baseline', json(pose));
    setBusy(false);
    if (res.ok) {
      applied.current += 1;
      setBaseline(res.data.baseline);
      setMessage('Added to your baseline.');
      const added = res.data.baseline.clips.findLast((clip) => !known.has(clip.id));
      if (added) setMarkedClipId(added.id);
    } else setMessage(res.error);
  }

  async function compare() {
    setBusy(true); setMessage(null);
    const res = await call<{ result: ActionChangeResult }>('/api/analysis/action-change', json(pose));
    setBusy(false);
    if (res.ok) setResult(res.data.result); else setMessage(res.error);
  }

  async function share(next: boolean) {
    const res = await call<{ baseline: BaselineState }>('/api/analysis/action-baseline', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ hand: pose.hand, sharedWithCoach: next }) });
    if (res.ok) { applied.current += 1; setBaseline(res.data.baseline); } else setMessage(res.error);
  }

  async function remove(id: string) {
    const res = await call<{ baseline: BaselineState }>(`/api/analysis/action-baseline?hand=${pose.hand}&clipId=${id}`, { method: 'DELETE' });
    if (res.ok) { applied.current += 1; setBaseline(res.data.baseline); } else setMessage(res.error);
  }

  const count = baseline?.clipCount ?? 0;
  const alreadyMarked = markedClipId != null && baseline?.clips.some((clip) => clip.id === markedClipId) === true;
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <section aria-label="Your baseline" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 14, padding: 16, color: '#F4F2EC' }}>
        <h3 style={{ margin: 0, fontSize: 16 }}>Your baseline action</h3>
        <p style={{ margin: '4px 0 10px', fontSize: 13, color: 'rgba(244,242,236,0.6)' }}>
          {count} of {BASELINE_MIN_CLIPS} to {BASELINE_MAX_CLIPS} clips marked. Use clips of your normal action, filmed side-on.
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={mark} disabled={busy || alreadyMarked || count >= BASELINE_MAX_CLIPS}>Mark this clip as baseline</button>
          <button type="button" onClick={compare} disabled={busy || !baseline?.ready}>Compare this clip with my baseline</button>
        </div>
        {baseline && baseline.clips.length > 0 && (
          <ul style={{ margin: '10px 0 0', padding: 0, fontSize: 13 }}>
            {baseline.clips.map((clip, i) => (
              <li key={clip.id} style={{ listStyle: 'none', display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>Baseline clip {i + 1}</span>
                <button type="button" onClick={() => remove(clip.id)} aria-label={`Remove baseline clip ${i + 1}`}>Remove</button>
              </li>
            ))}
          </ul>
        )}
        {baseline && (
          <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 10, fontSize: 13 }}>
            <input type="checkbox" checked={baseline.sharedWithCoach} onChange={(e) => share(e.target.checked)} />
            Let my club coach see my baseline (adults only)
          </label>
        )}
        {message && <p role="status" style={{ margin: '10px 0 0', fontSize: 13 }}>{message}</p>}
      </section>
      {result && <WhatChangedCard result={result} onSeek={onSeek} />}
    </div>
  );
}
