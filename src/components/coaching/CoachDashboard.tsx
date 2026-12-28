'use client';

// Coach: My Sessions, laid out as on the phone (expo/app/(tabs)/sessions.tsx): a title with the upcoming count, three stats, an
// Upcoming / Past switch, one calendar row per booking, and the Manage tiles. The rows come from /api/coach/sessions (the same
// source as the phone, an under-18 shows by first name until the DBS check is valid). On the website a coach can also accept or
// decline a request and mark a confirmed session complete, right on its row.

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import '@/components/phase08/p8.css';
import { PageTitle, Note } from '@/components/app/blocks';
import { completeSession, updateBookingStatus } from '@/lib/actions/coaching';
import { formatScores } from '@/lib/utils/format';

type Booking = { id: string; date: string; time: string | null; status: string; paid: number; title: string; player: string; junior: boolean };
type Data = { access: 'full' | 'limited'; today: string; sessions: Booking[] };
type Which = 'upcoming' | 'past';

const NOT_A_COACH = 'This is for coaches.';
const LIME = '#C6FF1A';
const CREAM = '#F0E2BE';
const TEAL = '#2DD4BF';
const CHERRY = '#D0112B';
const PANEL = '#121A36';
const LINE = 'rgba(255,255,255,0.12)';
const card: CSSProperties = { background: PANEL, border: `1px solid ${LINE}`, borderRadius: 14 };

const parts = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(d.getTime())) return { day: '', date: iso.slice(0, 10) };
  return { day: d.toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase(), date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) };
};
const statusLabel = (s: string) => (s === 'completed' ? 'DONE' : s === 'confirmed' ? 'BOOKED' : s.toUpperCase());

function Btn({ label, onClick, busy, fill, ink, outline }: { label: string; onClick: () => void; busy: boolean; fill?: string; ink?: string; outline?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={busy}
      style={{ minHeight: 40, padding: '0 16px', borderRadius: 999, border: outline ? '1px solid rgba(255,255,255,0.3)' : 'none', background: outline ? 'transparent' : (fill ?? LIME), color: ink ?? '#0A1024', fontSize: 13, fontWeight: 800, cursor: busy ? 'not-allowed' : 'pointer', opacity: busy ? 0.6 : 1 }}>
      {busy ? 'Working' : label}
    </button>
  );
}

export function CoachDashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [which, setWhich] = useState<Which>('upcoming');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, string>>({});

  const [reloads, setReloads] = useState(0);
  const reload = () => setReloads((n) => n + 1);
  useEffect(() => {
    let live = true;
    fetch('/api/coach/sessions')
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok) throw new Error(d?.error ?? 'Could not load your sessions.');
        if (live) { setData(d as Data); setError(''); }
      })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'Could not load your sessions.'); });
    return () => { live = false; };
  }, [reloads]);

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
    <div className="p8-coach" style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: "'Inter', sans-serif" }}>
      <PageTitle tag={data ? `${upcoming.length} UPCOMING` : undefined}>My Sessions</PageTitle>
      {!data && !error && <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>Loading…</p>}
      {notACoach && (
        <>
          <div style={{ ...card, padding: 14, borderColor: LIME }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: LIME }}>ONE STEP LEFT</div>
            <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>Finish your coach profile</div>
            <div style={{ fontSize: 13, lineHeight: 1.45, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>Your sessions appear here once your profile is set up and someone books you.</div>
          </div>
          <Link href="/coach" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: 50, padding: '0 22px', borderRadius: 999, background: LIME, color: '#0A1024', fontWeight: 700, fontSize: 15, textDecoration: 'none' }}>Set up my coach profile</Link>
        </>
      )}
      {!!error && !notACoach && (
        <div style={{ ...card, padding: 14, borderColor: '#F8509A' }}>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#F8509A' }}>COULD NOT LOAD</div>
          <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>Your sessions did not load.</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>{error}</div>
        </div>
      )}
      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {([['Upcoming', upcoming.length, '#fff'], ['Past', past.length, '#fff'], ['Scores earned', formatScores(earned), LIME]] as const).map(([l, v, c]) => (
              <div key={l} style={{ ...card, padding: 12 }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: c, fontVariantNumeric: 'tabular-nums' }}>{v}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8 }} role="group" aria-label="Show">
            {(['upcoming', 'past'] as const).map((w) => (
              <button key={w} type="button" onClick={() => setWhich(w)} aria-pressed={which === w}
                style={{ minHeight: 40, padding: '0 16px', borderRadius: 999, border: `1px solid ${which === w ? LIME : 'rgba(255,255,255,0.2)'}`, background: which === w ? LIME : 'transparent', color: which === w ? '#0A1024' : '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
                {w === 'upcoming' ? 'Upcoming' : 'Past'}
              </button>
            ))}
          </div>
          {shown.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {shown.map((b) => {
                const p = parts(b.date);
                const colour = b.junior ? CREAM : b.status === 'completed' ? TEAL : LIME;
                return (
                  <div key={b.id} style={{ ...card, padding: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ flex: 'none', width: 46, textAlign: 'center' }}>
                        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', color: 'rgba(255,255,255,0.72)' }}>{p.day}</div>
                        <div style={{ fontSize: 14, fontWeight: 800 }}>{p.date}</div>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{b.title} · {b.player}</div>
                        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)', marginTop: 2 }}>{b.time ? `${b.time.slice(0, 5)} · ` : ''}{b.junior ? 'Under 18, via parent' : 'Direct'}</div>
                      </div>
                      <span style={{ flex: 'none', fontSize: 12, fontWeight: 700, color: colour }}>{statusLabel(b.status)}</span>
                    </div>
                    {which === 'upcoming' && b.status === 'pending' && (
                      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        <Btn label="Accept" busy={busy === b.id} onClick={() => setStatus(b.id, 'confirmed')} />
                        <Btn label="Decline" busy={busy === b.id} fill={CHERRY} ink="#FFFFFF" onClick={() => setStatus(b.id, 'cancelled')} />
                      </div>
                    )}
                    {which === 'upcoming' && b.status === 'confirmed' && (
                      <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <textarea placeholder="Optional coach notes" rows={2} value={notes[b.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [b.id]: e.target.value }))}
                          style={{ width: '100%', boxSizing: 'border-box', padding: '8px 10px', borderRadius: 10, background: '#0A1024', border: `1px solid ${LINE}`, color: '#fff', fontSize: 13, fontFamily: "'Inter', sans-serif" }} />
                        <div><Btn label="Mark complete" busy={busy === b.id} fill={CREAM} onClick={() => complete(b.id)} /></div>
                      </div>
                    )}
                    {messages[b.id] && <p role="status" style={{ margin: '8px 0 0', fontSize: 12, color: messages[b.id].startsWith('Completed') ? LIME : '#F8509A' }}>{messages[b.id]}</p>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ ...card, padding: 14, borderColor: LIME }}>
              <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: LIME }}>{which === 'upcoming' ? 'NOTHING BOOKED' : 'NO PAST SESSIONS'}</div>
              <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{which === 'upcoming' ? 'New bookings appear here.' : 'Finished sessions appear here.'}</div>
            </div>
          )}
          <h2 style={{ margin: '6px 0 0', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>Manage</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            {([
              ['LISTINGS', 'My sessions', 'Create and edit', LIME, '/coaching?tab=coach', 'cal'],
              ['GROUPS', 'Small-Group Sessions', 'Up to six players', TEAL, '/small-group', 'users'],
              ['PAYOUTS', 'Prices and earnings', 'Your two price sheets', CREAM, '/coach/payouts', 'coins'],
            ] as const).map(([label, title, sub, color, href, icon]) => (
              <Link key={label} href={href} style={{ ...card, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, color: '#fff', textDecoration: 'none', minHeight: 110 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color }}><AppIcon name={icon} size={16} stroke={1.8} draw={false} />{label}</span>
                <span style={{ fontSize: 15, fontWeight: 700 }}>{title}</span>
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>{sub}</span>
              </Link>
            ))}
          </div>
          <Note>Accept requests and mark sessions complete here. Prices and payouts are in Payouts and Pricing.</Note>
        </>
      )}
    </div>
  );
}
