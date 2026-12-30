'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import '@/components/phase08c/p8c.css';

const btn = 'p8c-btn';
const primary = 'p8c-btn primary';

export function CodeCard({ clubId, code, link }: { clubId: string; code: string | null; link: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState<'ok' | 'err'>('ok');
  const [shown, setShown] = useState<{ code: string | null; link: string | null }>({ code, link });

  async function rotate() {
    if (shown.code && !window.confirm('Make a new join code? The old code stops working straight away.')) return;
    setBusy(true); setMsg(''); setMsgKind('ok');
    const res = await fetch('/api/club/join-code', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clubId }) });
    setBusy(false);
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setMsgKind('err'); setMsg(j.error ?? 'Could not make a new code.'); return; }
    setShown({ code: j.code, link: j.inviteLink });
    router.refresh();
  }
  async function copy(text: string, what: string) {
    try { await navigator.clipboard.writeText(text); setMsgKind('ok'); setMsg(`${what} copied.`); } catch { setMsgKind('err'); setMsg('Copy failed. Select the text instead.'); }
  }
  return (
    <div className="p8c-plate p8c-code">
      <div>
        <p className="p8c-label">Club join code</p>
        <p className="p8c-codeval">{shown.code ?? 'No code yet'}</p>
        <div className="p8c-row-actions">
          {shown.code ? <button type="button" className={btn} onClick={() => copy(shown.code as string, 'Code')}>Copy code</button> : null}
          <button type="button" className={primary} disabled={busy} onClick={rotate}>{busy ? 'Working' : shown.code ? 'Rotate code' : 'Make a code'}</button>
        </div>
      </div>
      <div>
        <p className="p8c-label">Club invite link</p>
        <p style={{ margin: '6px 0 0', wordBreak: 'break-all', fontSize: 14 }}>{shown.link ?? 'Made when you make the first code.'}</p>
        {shown.link ? <div className="p8c-row-actions"><button type="button" className={btn} onClick={() => copy(shown.link as string, 'Link')}>Copy link</button></div> : null}
      </div>
      {msg ? <p role={msgKind === 'err' ? 'alert' : 'status'} className="p8c-status" data-kind={msgKind}>{msg}</p> : null}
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
    <li className="p8c-member" data-status={status}>
      <span style={{ minWidth: 0 }}>
        <b>{name}</b>
        <small>{status === 'pending' ? 'Waiting for approval' : 'Member'}</small>
      </span>
      <span className="acts">
        {err ? <span role="alert" className="p8c-status" data-kind="err">{err}</span> : null}
        {status === 'pending' ? <button type="button" className={primary} disabled={busy} onClick={() => act('approve')}>Approve</button> : null}
        <button type="button" className={btn} disabled={busy} onClick={() => act('remove')}>{status === 'pending' ? 'Decline' : 'Remove'}</button>
      </span>
    </li>
  );
}
