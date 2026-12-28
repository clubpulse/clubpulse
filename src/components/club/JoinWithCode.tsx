'use client';

import { useState } from 'react';
import '@/components/phase09c/p9c.css';

export function JoinWithCode() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const res = await fetch('/api/club/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) });
    setBusy(false);
    const j = await res.json().catch(() => ({}));
    setMsg(res.ok ? { ok: true, text: 'You are in. Your club saving now applies at checkout.' } : { ok: false, text: j.error ?? 'That code is not valid.' });
  }
  return (
    <form onSubmit={submit} className="p9c p9c-plate p9c-pad" style={{ marginTop: 20, gap: 12 }}>
      <label className="p9c-label" htmlFor="code">Club join code</label>
      <input id="code" className="p9c-field" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" required style={{ fontSize: 20, letterSpacing: '.12em', fontFamily: 'ui-monospace, monospace', minHeight: 52 }} />
      <button type="submit" className="p9c-btn primary" disabled={busy || code.length < 4}>{busy ? 'Checking' : 'Join'}</button>
      {msg ? <p className="p9c-status" data-kind={msg.ok ? 'ok' : 'err'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p> : null}
    </form>
  );
}
