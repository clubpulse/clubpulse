'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

const btn = { minHeight: 44, padding: '0 18px', borderRadius: 12, border: '1px solid rgba(255,255,255,.2)', background: 'transparent', color: '#fff', fontWeight: 700, cursor: 'pointer' } as const;
const primary = { ...btn, background: '#C6FF1A', color: '#0A1024', border: 'none' } as const;

export function CodeCard({ clubId, code, link }: { clubId: string; code: string | null; link: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [shown, setShown] = useState<{ code: string | null; link: string | null }>({ code, link });

  async function rotate() {
    if (shown.code && !window.confirm('Make a new join code? The old code stops working straight away.')) return;
    setBusy(true); setMsg('');
    const res = await fetch('/api/club/join-code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clubId }) });
    setBusy(false);
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setMsg(j.error ?? 'Could not make a new code.'); return; }
    setShown({ code: j.code, link: j.inviteLink });
    router.refresh();
  }
  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); setMsg(`${what} copied.`); } catch { setMsg('Copy failed. Select the text instead.'); }
  }
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.6)' }}>Club join code</p>
        <p style={{ margin: '6px 0 0', fontFamily: 'ui-monospace, monospace', fontSize: 30, fontWeight: 800, letterSpacing: '.12em' }}>{shown.code ?? 'No code yet'}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          {shown.code ? <button type="button" style={btn} onClick={() => copy(shown.code as string, 'Code')}>Copy code</button> : null}
          <button type="button" style={primary} disabled={busy} onClick={rotate}>{busy ? 'Working' : shown.code ? 'Rotate code' : 'Make a code'}</button>
        </div>
      </div>
      <div>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.6)' }}>Club invite link</p>
        <p style={{ margin: '6px 0 0', wordBreak: 'break-all' }}>{shown.link ?? 'Made when you make the first code.'}</p>
        {shown.link ? <button type="button" style={{ ...btn, marginTop: 8 }} onClick={() => copy(shown.link as string, 'Link')}>Copy link</button> : null}
      </div>
      {msg ? <p role="status" style={{ margin: 0, color: '#C6FF1A' }}>{msg}</p> : null}
    </div>
  );
}

export function MemberRow({ clubId, userId, name, status }: { clubId: string; userId: string; name: string; status: 'pending' | 'verified' }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  async function act(action: 'approve' | 'remove') {
    setBusy(true); setErr('');
    const res = await fetch('/api/club/members', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clubId, userId, action }) });
    setBusy(false);
    if (!res.ok) { const j = await res.json().catch(() => ({})); setErr(j.error ?? 'Failed'); return; }
    router.refresh();
  }
  return (
    <li style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderTop: '1px solid rgba(255,255,255,.08)' }}>
      <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</span>
      <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {err ? <span role="alert" style={{ color: '#fca5a5', fontSize: 12 }}>{err}</span> : null}
        {status === 'pending' ? <button type="button" style={primary} disabled={busy} onClick={() => act('approve')}>Approve</button> : null}
        <button type="button" style={btn} disabled={busy} onClick={() => act('remove')}>{status === 'pending' ? 'Decline' : 'Remove'}</button>
      </span>
    </li>
  );
}
