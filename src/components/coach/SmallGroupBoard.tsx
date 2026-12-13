'use client';

import { useCallback, useEffect, useState } from 'react';
import { pounds } from '@/lib/payments/pricing';

type Session = { id: string; title: string; description: string; venue: string | null; starts_at: string; price_pence: number; min_players: number; max_players: number; spots_left: number; interested: boolean; booked: boolean };
const card: React.CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,.12)', borderRadius: 16, padding: 20, color: '#fff' };
const lime: React.CSSProperties = { minHeight: 48, padding: '0 20px', borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 700, cursor: 'pointer', font: 'inherit' };

/** SHIFTUP small-group sessions. Players and parents book and pay upfront; DBS-verified coaches express interest. */
export function SmallGroupBoard({ isCoach, canBook }: { isCoach: boolean; canBook: boolean }) {
  const [list, setList] = useState<Session[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const load = useCallback(async () => { const r = await fetch('/api/small-group'); setList(r.ok ? (await r.json()).sessions : []); }, []);
  useEffect(() => { const t = setTimeout(() => void load(), 0); return () => clearTimeout(t); }, [load]);

  async function book(id: string) {
    setBusy(id); setErr('');
    const r = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'small_group', sessionId: id }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.url) { window.location.assign(j.url); return; }
    setErr(j.error ?? 'Could not start checkout.'); setBusy(null);
  }
  async function interest(id: string) {
    setBusy(id); setErr('');
    const r = await fetch('/api/small-group', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionId: id }) });
    if (!r.ok) setErr((await r.json().catch(() => ({}))).error ?? 'Could not save your interest.');
    setBusy(null); void load();
  }

  if (list === null) return <p>Loading sessions...</p>;
  if (!list.length) return <div style={card}><b>No sessions open right now.</b><p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,.8)' }}>SHIFTUP lists new small-group sessions here and in your notifications.</p></div>;
  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 820 }}>
      {err ? <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{err}</p> : null}
      {list.map((s) => (
        <article key={s.id} style={card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ fontSize: 22, margin: 0 }}>{s.title}</h2>
              <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,.8)', fontSize: 14 }}>{new Date(s.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {s.venue ?? 'Venue to be confirmed'}</p>
            </div>
            <div style={{ textAlign: 'right' }}><div style={{ fontFamily: 'var(--font-syne)', fontWeight: 800, fontSize: 28 }}>{pounds(s.price_pence)}</div><div style={{ fontSize: 12, color: 'rgba(255,255,255,.75)' }}>fixed price per player</div></div>
          </div>
          {s.description ? <p style={{ margin: '12px 0 0', color: 'rgba(255,255,255,.85)', lineHeight: 1.55 }}>{s.description}</p> : null}
          <p style={{ margin: '12px 0 0', fontSize: 13, color: 'rgba(255,255,255,.75)' }}>{s.spots_left} of {s.max_players} spots left. Runs with {s.min_players} or more players. Paid upfront and refunded in full if it does not run.</p>
          <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {canBook ? (s.booked ? <b style={{ color: '#C6FF1A' }}>You are booked</b> : <button type="button" style={{ ...lime, opacity: s.spots_left ? 1 : 0.5 }} disabled={!s.spots_left || busy === s.id} onClick={() => book(s.id)}>{busy === s.id ? 'Opening checkout' : 'Book and pay with Square'}</button>) : null}
            {isCoach ? (s.interested ? <b style={{ color: '#C6FF1A' }}>Interest sent</b> : <button type="button" style={{ ...lime, background: 'transparent', color: '#fff', border: '1px solid rgba(255,255,255,.4)' }} disabled={busy === s.id} onClick={() => interest(s.id)}>Express interest to coach</button>) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
