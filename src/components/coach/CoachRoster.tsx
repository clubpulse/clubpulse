'use client';

// Coach: the roster as the phone shows it (expo/app/my-students.tsx and expo/app/(tabs)/clips.tsx). One component, two layouts:
//   mode="students"  My Students: header, filters, stats, a row per student with mark and fix, Coach tools, safeguarding card.
//   mode="reviews"   Student Clips: a Pending / Completed switch and a row per student.
// The data and the access rules come from /api/coach/students unchanged: a coach whose DBS check is not verified cannot work
// with under-18s, and those rows are hidden or marked.

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import { PageTitle, Note } from '@/components/app/blocks';
import '@/components/phase08/p8.css';

type Student = { id: string; name: string; junior: boolean; sessions: number; lastSession: string; mark: number | null; fix: string | null; blocked: boolean };
type Data = { access: 'full' | 'limited'; students: Student[] };
type Filter = 'all' | 'adult' | 'u18';
type View = 'pending' | 'done';

const NOT_A_COACH = 'This is for coaches.';
const LIME = '#C6FF1A';
const CREAM = '#F0E2BE';
const AMBER = '#FBBF24';
const PANEL = '#121A36';
const LINE = 'rgba(255,255,255,0.12)';
const day = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const studentProgressHref = (id: string) => `/form-guide?student=${encodeURIComponent(id)}`;

const card: CSSProperties = { background: PANEL, border: `1px solid ${LINE}`, borderRadius: 14 };

function Info({ label, text, sub, color = LIME }: { label: string; text: string; sub?: string; color?: string }) {
  return (
    <div style={{ ...card, padding: 14, borderColor: color }}>
      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{text}</div>
      {sub && <div style={{ fontSize: 13, lineHeight: 1.45, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      style={{ minHeight: 40, padding: '0 14px', borderRadius: 999, border: `1px solid ${on ? LIME : 'rgba(255,255,255,0.2)'}`, background: on ? LIME : 'transparent', color: on ? '#0A1024' : '#fff', fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>
      {children}
    </button>
  );
}

function Row({ icon, color, title, sub, tag, tagColor, href, onToggle, open, children }: { icon: string; color: string; title: string; sub: string; tag: string; tagColor: string; href?: string; onToggle?: () => void; open?: boolean; children?: ReactNode }) {
  const inner = (
    <>
      <span style={{ flex: 'none', width: 38, height: 38, borderRadius: 11, background: 'rgba(255,255,255,0.08)', display: 'grid', placeItems: 'center', color }}><AppIcon name={icon} size={18} stroke={1.8} draw={false} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 600 }}>{title}</span>
        <span style={{ display: 'block', fontSize: 12, lineHeight: 1.4, color: 'rgba(255,255,255,0.72)', marginTop: 2 }}>{sub}</span>
      </span>
      <span style={{ flex: 'none', fontSize: 12, fontWeight: 700, color: tagColor }}>{tag}</span>
      <span style={{ flex: 'none', color: 'rgba(255,255,255,0.72)', display: 'inline-flex', transform: open ? 'rotate(90deg)' : undefined }}><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>
    </>
  );
  const shell: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: 12, minHeight: 44, color: '#fff', textDecoration: 'none', width: '100%', background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', font: 'inherit' };
  return (
    <div style={card}>
      {href ? <Link href={href} style={shell}>{inner}</Link> : <button type="button" onClick={onToggle} aria-expanded={!!open} style={shell}>{inner}</button>}
      {children}
    </div>
  );
}

function Tile({ label, title, sub, color, href, icon }: { label: string; title: string; sub: string; color: string; href: string; icon: string }) {
  return (
    <Link href={href} style={{ ...card, padding: 14, display: 'flex', flexDirection: 'column', gap: 6, color: '#fff', textDecoration: 'none', minHeight: 110 }}>
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color }}><AppIcon name={icon} size={16} stroke={1.8} draw={false} />{label}</span>
      <span style={{ fontSize: 15, fontWeight: 700 }}>{title}</span>
      <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>{sub}</span>
    </Link>
  );
}

export function CoachRoster({ mode }: { mode: 'students' | 'reviews' }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [view, setView] = useState<View>('pending');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch('/api/coach/students')
      .then(async (r) => {
        const d = await r.json().catch(() => null);
        if (!r.ok) throw new Error(d?.error ?? 'Could not load your students.');
        if (live) { setData(d as Data); setError(''); }
      })
      .catch((e: unknown) => { if (live) setError(e instanceof Error ? e.message : 'Could not load your students.'); });
    return () => { live = false; };
  }, []);

  const notACoach = error === NOT_A_COACH;
  const students = data?.students ?? [];
  const awaiting = students.filter((s) => !s.blocked && s.mark === null).length;

  const setUp = (
    <>
      <Info label="ONE STEP LEFT" text="Finish your coach profile" sub={mode === 'students' ? 'You have the coach role, but your coach profile is not set up yet. Add your details and your students appear here as soon as someone books a session.' : 'Your clips appear here once your profile is set up and a student books a session.'} />
      <Link href="/coach" style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', minHeight: 50, padding: '0 22px', borderRadius: 999, background: LIME, color: '#0A1024', fontWeight: 700, fontSize: 15, textDecoration: 'none' }}>Set up my coach profile</Link>
    </>
  );
  const failed = !!error && !notACoach && (
    <>
      <Info label="COULD NOT LOAD" text={mode === 'students' ? 'Your students did not load.' : 'Your clips did not load.'} sub={error} color="#F8509A" />
      <button type="button" onClick={() => window.location.reload()} style={{ alignSelf: 'flex-start', minHeight: 44, padding: '0 20px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Try again</button>
    </>
  );
  const loading = !data && !error && <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>Loading…</p>;
  const limited = data?.access === 'limited' && (mode === 'students'
    ? <Info label="LIMITED ACCESS" text="Your DBS check is not verified yet, so you cannot work with under-18s." sub="Your club admin can verify it." color={AMBER} />
    : <Info label="LIMITED ACCESS" text="Your DBS check is not verified yet, so under-18 clips are hidden." color={AMBER} />);

  if (mode === 'reviews') {
    const visible = students.filter((s) => !s.blocked);
    const pending = visible.filter((s) => s.mark === null);
    const done = visible.filter((s) => s.mark !== null);
    const shown = view === 'pending' ? pending : done;
    return (
      <div className="p8-coach" style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: "'Inter', sans-serif" }}>
        <PageTitle tag={data ? `${pending.length} PENDING` : undefined}>Student Clips</PageTitle>
        {loading}
        {notACoach && setUp}
        {failed}
        {data && (
          <>
            {limited}
            <div style={{ display: 'flex', gap: 8 }} role="group" aria-label="Show">
              <Pill on={view === 'pending'} onClick={() => setView('pending')}>Pending</Pill>
              <Pill on={view === 'done'} onClick={() => setView('done')}>Completed</Pill>
            </div>
            {shown.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {shown.map((s) => (
                  <Row key={s.id} href={studentProgressHref(s.id)} icon={view === 'pending' ? 'clip' : 'check'} color={view === 'pending' ? AMBER : LIME} title={s.name}
                    sub={view === 'pending' ? `${plural(s.sessions, 'session')} · waiting for their first clip` : `Mark ${s.mark} · Fix: ${s.fix || 'none written'}`}
                    tag={s.junior ? 'Via parent' : view === 'pending' ? 'Pending' : 'Done'} tagColor={s.junior ? CREAM : view === 'pending' ? AMBER : LIME} />
                ))}
              </div>
            ) : (
              <Info label={view === 'pending' ? 'ALL CAUGHT UP' : 'NOTHING YET'} text={view === 'pending' ? 'No students are waiting on a clip.' : 'Reviewed clips appear here.'} />
            )}
            <Note>Tap a row for that student&apos;s technique progress.</Note>
          </>
        )}
      </div>
    );
  }

  const shown = students.filter((s) => filter === 'all' || (filter === 'adult' ? !s.junior : s.junior));
  return (
    <div className="p8-coach" style={{ display: 'flex', flexDirection: 'column', gap: 14, fontFamily: "'Inter', sans-serif" }}>
      <div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>{data ? `Active roster · ${plural(students.length, 'player')}` : 'Active roster'}</div>
        <PageTitle>My Students</PageTitle>
      </div>
      {limited}
      {loading}
      {notACoach && setUp}
      {failed}
      {data && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {[['Students', students.length, '#fff'], ['Sessions', students.reduce((n, x) => n + x.sessions, 0), '#fff'], ['Awaiting a clip', awaiting, awaiting ? AMBER : '#fff']].map(([l, v, c]) => (
              <div key={String(l)} style={{ ...card, padding: 12 }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: String(c), fontVariantNumeric: 'tabular-nums' }}>{v}</div>
                <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>{l}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="group" aria-label="Filter students">
            <Pill on={filter === 'all'} onClick={() => setFilter('all')}>All</Pill>
            <Pill on={filter === 'adult'} onClick={() => setFilter('adult')}>Senior</Pill>
            <Pill on={filter === 'u18'} onClick={() => setFilter('u18')}>U-18 (via Parent)</Pill>
          </div>
          {shown.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {shown.map((s) => {
                const colour = s.junior ? CREAM : LIME;
                const isOpen = open === s.id;
                return (
                  <Row key={s.id} icon="user" color={colour} title={s.name} open={isOpen} onToggle={() => setOpen(isOpen ? null : s.id)}
                    sub={s.blocked ? 'Waiting for your DBS check' : s.mark !== null ? `Mark ${s.mark} · Fix: ${s.fix ? s.fix : 'none written'}` : `${plural(s.sessions, 'session')} · no clip analysed yet`}
                    tag={s.junior ? 'Via parent' : 'Direct'} tagColor={colour}>
                    {isOpen && (
                      <div style={{ padding: '10px 12px 12px', display: 'flex', flexDirection: 'column', gap: 8, borderTop: `1px solid ${LINE}` }}>
                        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.78)' }}>{s.junior ? 'Under 18 · ' : ''}{plural(s.sessions, 'session')} · last {day(s.lastSession)}</div>
                        {s.blocked ? <div style={{ fontSize: 13, lineHeight: 1.45 }}>You can work with this student once your DBS check is verified.</div> : (
                          <>
                            {s.mark !== null && <div style={{ fontSize: 14, fontWeight: 700 }}>Latest mark <span style={{ color: LIME }}>{s.mark}</span></div>}
                            <div style={{ fontSize: 13, lineHeight: 1.45, color: 'rgba(255,255,255,0.85)' }}>{s.mark === null ? 'No clip analysed yet. Ask them to upload one from the Analysis tab.' : s.fix || 'Analysed. No fix was written for this clip.'}</div>
                            <Link href={studentProgressHref(s.id)} style={{ alignSelf: 'flex-start', minHeight: 40, padding: '0 14px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.3)', display: 'inline-flex', alignItems: 'center', color: '#fff', fontWeight: 800, fontSize: 13, textDecoration: 'none' }}>Full history</Link>
                          </>
                        )}
                      </div>
                    )}
                  </Row>
                );
              })}
            </div>
          ) : (
            <Info label={students.length === 0 ? 'NO STUDENTS YET' : 'NOBODY HERE'} text={students.length === 0 ? 'They appear here when someone books a session with you.' : 'No students match this filter.'} sub={students.length === 0 ? 'Open Sessions to see what is coming up.' : undefined} />
          )}
          <Note>Wellness is never shown for under-18s. Tap a student for their latest fix and full history.</Note>
        </>
      )}
      {(data || notACoach) && (
        <>
          <h2 style={{ margin: '6px 0 0', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em' }}>Coach tools</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            <Tile label="REVIEWS" title="Student clips" sub="Pending and completed" color={AMBER} href="/analyse" icon="clip" />
            <Tile label="SESSIONS" title="1-to-1 and groups" sub="Upcoming and past" color="#2DD4BF" href="/coaching?tab=coach" icon="cal" />
            <Tile label="PAYOUTS" title="Prices and earnings" sub="Your two price sheets" color={CREAM} href="/coach/payouts" icon="coins" />
          </div>
          <div style={{ background: CREAM, color: '#0A1024', borderRadius: 14, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em' }}>SAFEGUARDING</div>
            <div style={{ fontSize: 17, fontWeight: 800, marginTop: 4 }}>Something not right?</div>
            <p style={{ margin: '4px 0 12px', fontSize: 14, lineHeight: 1.45 }}>Report a concern straight to the club safeguarding lead. Every report is logged.</p>
            <Link href="/parent/concern" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, padding: '0 18px', borderRadius: 999, background: '#0A1024', color: '#fff', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>Report a Concern</Link>
          </div>
        </>
      )}
    </div>
  );
}
