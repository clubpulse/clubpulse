'use client';

import { useState } from 'react';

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
    <form onSubmit={submit} style={{ marginTop: 20, display: 'grid', gap: 12 }}>
      <label htmlFor="code" style={{ fontWeight: 700 }}>Club join code</label>
      <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoCapitalize="characters" autoComplete="off" required style={{ minHeight: 48, borderRadius: 12, padding: '0 14px', fontSize: 20, letterSpacing: '.12em', fontFamily: 'ui-monospace, monospace', background: 'rgba(255,255,255,.08)', color: '#fff', border: '1px solid rgba(255,255,255,.2)' }} />
      <button type="submit" disabled={busy || code.length < 4} style={{ minHeight: 48, borderRadius: 12, border: 'none', background: '#C6FF1A', color: '#0A1024', fontWeight: 800 }}>{busy ? 'Checking' : 'Join'}</button>
      {msg ? <p role={msg.ok ? 'status' : 'alert'} style={{ margin: 0, color: msg.ok ? '#C6FF1A' : '#fca5a5' }}>{msg.text}</p> : null}
    </form>
  );
}
