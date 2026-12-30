'use client';

// Coach: My Sessions, laid out as on the phone (expo/app/(tabs)/sessions.tsx): a title with the upcoming count, three stats, an
// Upcoming / Past switch, one calendar row per booking, and the Manage tiles. The rows come from /api/coach/sessions (the same
// source as the phone, an under-18 shows by first name until the DBS check is valid). On the website a coach can also accept or
// decline a request and mark a confirmed session complete, right on its row.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import '@/components/phase08/p8.css';
import '@/components/phase10c/p10c.css';
import { PageTitle, Note } from '@/components/app/blocks';
import { completeSession, updateBookingStatus } from '@/lib/actions/coaching';
import { formatScores } from '@/lib/utils/format';

type Booking = { id: string; date: string; time: string | null; status: string; paid: number; title: string; player: string; junior: boolean };
type Data = { access: 'full' | 'limited'; today: string; sessions: Booking[] };
type Which = 'upcoming' | 'past';

const NOT_A_COACH = 'This is for coaches.';
const parts = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return { day: '', date: iso.slice(0, 10) };
  return { day: d.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase(), date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
};
const statusLabel = (s: string) => (s === 'completed' ? 'DONE' : s === 'confirmed' ? 'BOOKED' : s.toUpperCase());

function Btn({ label, onClick, busy, kind }: { label: string; onClick: () => void; busy: boolean; kind?: 'primary' | 'danger' | 'ok' }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} className={`p10c-btn sm ${kind ?? 'primary'}`}>
      {busy ? 'Working' : label}
    </button>
  );
}

export function CoachDashboard({ fixture }: { fixture?: Data } = {}) {
  const [data, setData] = useState<Data | null>(fixture ?? null);
  const [error, setError] = useState('');
  const [which, setWhich] = useState<Which>('upcoming');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});

  const [reloads, setReloads] = useState(0);
  const reload = () => setReloads((n) => n + 1);
  useEffect(() => {
    if (fixture) return;
    let live = true;
    fetch('/api/coach/sessions')
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok) throw new Error(d?.error ?? 'Could not load your sessions.');
        if (live) { setData(d as Data); setError(''); }
      })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'Could not load your sessions.'); });
    return () => { live = false; };
  }, [reloads, fixture]);

  async function setStatus(id: string, status: 'confirmed' | 'cancelled') {
    setBusy(id);
    const res = await updateBookingStatus(id, status);
    setBusy(null);
    if (res.success) reload(); else setMessages((m) => ({ ...m, [id]: res.error }));
  }
  async function complete(id: string) {
    setBusy(id);
    const res = await completeSession(id, notes[id]);
    setBusy(null);
    if (res.success) { setMessages((m) => ({ ...m, [id]: `Completed. You earned ${formatScores(res.data.coach_creds_earned)} Scores.` })); reload(); }
    else setMessages((m) => ({ ...m, [id]: res.error }));
  }

  const all = data?.sessions ?? [];
  const today = data?.today ?? '';
  const isUpcoming = (b: Booking) => b.date >= today && b.status !== 'completed';
  const upcoming = all.filter(isUpcoming);
  const past = all.filter((b) => !isUpcoming(b)).reverse();
  const shown = which === 'upcoming' ? upcoming : past;
  const earned = all.filter((b) => b.status === 'completed').reduce((n, b) => n + b.paid, 0);
  const notACoach = error === NOT_A_COACH;

  return (
    <div className="p8-coach p10c" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <PageTitle tag={data ? `${upcoming.length} UPCOMING` : undefined}>My Sessions</PageTitle>
      {!data && !error && <p className="p10c-muted" role="status">Loading</p>}
      {notACoach && (
        <>
          <div className="p10c-note" data-kind="lime">
            <b>One step left</b>
            Finish your coach profile. Your sessions appear here once your profile is set up and someone books you.
          </div>
          <Link href="/coach" className="p10c-btn primary" style={{ alignSelf: 'flex-start' }}>Set up my coach profile</Link>
        </>
      )}
      {!!error && !notACoach && (
        <div className="p10c-note" data-kind="err" role="alert">
          <b>Could not load</b>
          Your sessions did not load. {error}
        </div>
      )}
      {data && (
        <>
          <div className="p10c-figures">
            {([['Upcoming', upcoming.length, false], ['Past', past.length, false], ['Scores earned', formatScores(earned), true]] as const).map(([l, v, lime]) => (
              <div key={l} className="p10c-figure">
                <b style={lime ? { color: '#C6FF1A' } : undefined}>{v}</b>
                <span>{l}</span>
              </div>
            ))}
          </div>
          <div className="p10c-actions" role="group" aria-label="Show">
            {(['upcoming', 'past'] as const).map((w) => (
              <button key={w} type="button" onClick={() => setWhich(w)} aria-pressed={which === w}
                className={`p10c-btn sm ${which === w ? 'primary' : ''}`}>
                {w === 'upcoming' ? 'Upcoming' : 'Past'}
              </button>
            ))}
          </div>
          {shown.length > 0 ? (
            <ul className="p10c-list">
              {shown.map((b) => {
                const p = parts(b.date);
                const k = b.junior ? '#F0E2BE' : b.status === 'completed' ? '#2DD4BF' : '#C6FF1A';
                return (
                  <li key={b.id} className="p10c-plate p10c-pad">
                    <div className="p10c-row" style={{ ['--k' as string]: k }}>
                      <div>
                        <b>{b.title} · {b.player}</b>
                        <small>{p.day} {p.date}{b.time ? ` · ${b.time.slice(0, 5)}` : ''} · {b.junior ? 'Under 18, via parent' : 'Direct'}</small>
                      </div>
                      <span className="p10c-tag" data-kind={b.status === 'completed' ? 'ok' : b.status === 'pending' ? 'warn' : undefined}>{statusLabel(b.status)}</span>
                    </div>
                    {which === 'upcoming' && b.status === 'pending' && (
                      <div className="p10c-actions" style={{ marginTop: 10 }}>
                        <Btn label="Accept" busy={busy === b.id} onClick={() => setStatus(b.id, 'confirmed')} />
                        <Btn label="Decline" busy={busy === b.id} kind="danger" onClick={() => setStatus(b.id, 'cancelled')} />
                      </div>
                    )}
                    {which === 'upcoming' && b.status === 'confirmed' && (
                      <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <textarea className="p10c-field" aria-label="Optional coach notes" placeholder="Optional coach notes" rows={2} value={notes[b.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [b.id]: e.target.value }))} />
                        <div><Btn label="Mark complete" busy={busy === b.id} kind="ok" onClick={() => complete(b.id)} /></div>
                      </div>
                    )}
                    {messages[b.id] && <p role="status" className="p10c-status" data-kind={messages[b.id].startsWith('Completed') ? 'ok' : 'err'} style={{ marginTop: 8 }}>{messages[b.id]}</p>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="p10c-note" data-kind="lime">
              <b>{which === 'upcoming' ? 'Nothing booked' : 'No past sessions'}</b>
              {which === 'upcoming' ? 'New bookings appear here.' : 'Finished sessions appear here.'}
            </div>
          )}
          <h2 className="p10c-h2">Manage</h2>
          <div className="p10c-grid">
            {([
              ['LISTINGS', 'My sessions', 'Create and edit', '/coaching?tab=coach', 'cal'],
              ['GROUPS', 'Small-Group Sessions', 'Up to six players', '/small-group', 'users'],
              ['PAYOUTS', 'Prices and earnings', 'Your two price sheets', '/coach/payouts', 'coins'],
            ] as const).map(([label, title, sub, href, icon]) => (
              <Link key={label} href={href} className="p10c-card">
                <span className="sub" style={{ display: 'flex', alignItems: 'center', gap: 8 }}><AppIcon name={icon} size={16} stroke={1.8} draw={false} />{label}</span>
                <span className="name">{title}</span>
                <span className="sub">{sub}</span>
              </Link>
            ))}
          </div>
          <Note>Accept requests and mark sessions complete here. Prices and payouts are in Payouts and Pricing.</Note>
        </>
      )}
    </div>
  );
}
