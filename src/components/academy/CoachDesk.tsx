'use client';

import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { BookOpenCheck, ChevronDown, CircleAlert, Check, MessageSquareText, Route, Send, UsersRound } from 'lucide-react';
import { Disclosure } from '@/components/ui/Disclosure';
import { CoachIqAssign, CoachPlanBuilder, PlansToVerify, type ReviewPlan } from '@/components/academy/CoachPlanTools';

type Player = { id: string; name: string };
type Lesson = { id: string; title: string; track: string };
type Step = { tier: string; label: string; title: string };
type Desk = {
  players: Player[];
  lessons: Lesson[];
  pathways: Array<{ key: string; title: string; steps: Step[] }>;
  squads: Array<{ id: string; name: string; playerIds: string[] }>;
  buildPlayers?: Player[];
  reviews?: ReviewPlan[];
};

async function post(body: object) {
  const res = await fetch('/api/academy/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'Could not save that.');
  return json;
}

const card: CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16 };
const label: CSSProperties = { display: 'grid', gap: 6, fontSize: 13, fontWeight: 700, color: 'rgba(255,255,255,0.8)' };
const field: CSSProperties = { width: '100%', minHeight: 48, boxSizing: 'border-box', borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: '#0A1024', color: '#fff', fontSize: 16, padding: '0 14px', font: 'inherit' };
const primary: CSSProperties = { minHeight: 48, borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16, padding: '0 20px', cursor: 'pointer' };
const quiet: CSSProperties = { minHeight: 48, borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: 'transparent', color: '#fff', fontWeight: 700, fontSize: 16, padding: '0 20px', cursor: 'pointer' };
const note: CSSProperties = { margin: 0, fontSize: 14, lineHeight: 1.5, color: 'rgba(255,255,255,0.75)' };

/** A select that is clearly a select on dark Ink: visible border, Lime chevron on the right. */
function Pick({ text, value, onChange, children }: { text: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <label style={label}>
      {text}
      <span style={{ position: 'relative', display: 'block' }}>
        <select value={value} onChange={(e) => onChange(e.target.value)} style={{ ...field, appearance: 'none', WebkitAppearance: 'none', paddingRight: 44 }}>{children}</select>
        <ChevronDown aria-hidden size={20} color="#C6FF1A" style={{ position: 'absolute', right: 14, top: 14, pointerEvents: 'none' }} />
      </span>
    </label>
  );
}

export function CoachDesk() {
  const [desk, setDesk] = useState<Desk | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState('');
  const [squadId, setSquadId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [noteText, setNote] = useState('');
  const [focus, setFocus] = useState('');
  const [pathway, setPathway] = useState('batting');
  const [tier, setTier] = useState('beginner');
  const [squadName, setSquadName] = useState('');
  const [squadPlayers, setSquadPlayers] = useState<string[]>([]);

  useEffect(() => {
    let live = true;
    fetch('/api/academy/coach').then((r) => r.json().then((j) => ({ ok: r.ok, j }))).then(({ ok, j }) => {
      if (!live) return;
      if (!ok) setError(j.error ?? 'Coach desk is not available.');
      else { setDesk(j); setPlayerId(j.players[0]?.id ?? ''); setLessonId(j.lessons[0]?.id ?? ''); }
    }).catch(() => { if (live) setError('Could not load the coach desk.'); });
    return () => { live = false; };
  }, []);

  const target = () => (squadId ? { squadId } : { playerId });

  async function run(body: object, done: string) {
    setError(null); setNotice(null);
    try { await post(body); setNotice(done); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not save that.'); }
  }

  if (!desk && !error) return <p style={note}>Loading the coach desk...</p>;
  if (!desk) return <p role="alert" style={{ ...card, color: '#F0E2BE', margin: 0 }}>{error}</p>;
  const steps = desk.pathways.find((p) => p.key === pathway)?.steps ?? [];
  const empty = desk.players.length === 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <p style={{ ...note, fontSize: 15 }}>Pick one player, or a squad, then do one thing.</p>
      {error && <p role="alert" style={{ ...card, margin: 0, display: 'flex', gap: 10, alignItems: 'center', borderColor: '#F8509A', color: '#fff' }}><CircleAlert aria-hidden size={20} color="#F8509A" />{error}</p>}
      {notice && <p role="status" style={{ ...card, margin: 0, display: 'flex', gap: 10, alignItems: 'center', borderColor: '#C6FF1A', color: '#fff' }}><Check aria-hidden size={20} color="#C6FF1A" />{notice}</p>}

      {empty ? (
        <div style={{ ...card, display: 'grid', justifyItems: 'center', gap: 8, textAlign: 'center', padding: 24 }}>
          <span aria-hidden style={{ width: 48, height: 48, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'rgba(198,255,26,0.12)' }}><UsersRound size={26} color="#C6FF1A" /></span>
          <strong style={{ fontSize: 17 }}>No players yet</strong>
          <p style={{ ...note, maxWidth: 360 }}>A player needs to be in your club, or to have a confirmed session with you.</p>
        </div>
      ) : (
        <div style={{ ...card, display: 'grid', gap: 12 }}>
          <Pick text="Player" value={playerId} onChange={(v) => { setPlayerId(v); setSquadId(''); }}>
            {desk.players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Pick>
          {desk.squads.length > 0 && (
            <Pick text="Or a squad" value={squadId} onChange={setSquadId}>
              <option value="">No squad</option>
              {desk.squads.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.playerIds.length})</option>)}
            </Pick>
          )}
        </div>
      )}

      {!empty && (
        <>
          <Disclosure icon={BookOpenCheck} title="Assign a lesson" hint="Set one Academy lesson">
            <Pick text="Lesson" value={lessonId} onChange={setLessonId}>
              {desk.lessons.map((l) => <option key={l.id} value={l.id}>{l.track}: {l.title}</option>)}
            </Pick>
            <button type="button" style={primary} onClick={() => run({ action: 'assign', kind: 'lesson', lessonId, ...target() }, 'Lesson assigned.')}>Assign</button>
          </Disclosure>

          <Disclosure icon={Send} title="Send your practice plan" hint="The plan you made most recently">
            <p style={note}>Sends the plan you made most recently.</p>
            <button type="button" style={primary} onClick={() => run({ action: 'assign', kind: 'plan', ...target() }, 'Plan sent.')}>Send plan</button>
          </Disclosure>

          <Disclosure icon={MessageSquareText} title="Leave a note" hint="A short note and one focus">
            <label style={label}>Note<input value={noteText} maxLength={280} onChange={(e) => setNote(e.target.value)} style={field} /></label>
            <label style={label}>One focus<input value={focus} maxLength={120} onChange={(e) => setFocus(e.target.value)} style={field} /></label>
            <button type="button" style={{ ...primary, opacity: squadId ? 0.4 : 1 }} disabled={!!squadId} onClick={() => run({ action: 'feedback', playerId, lessonId, note: noteText, focus }, 'Note saved.')}>Save note</button>
            {squadId && <p style={note}>A note is for one player. Clear the squad first.</p>}
          </Disclosure>

          <Disclosure icon={Route} title="Mark a pathway step" hint="Learning or secure">
            <Pick text="Pathway" value={pathway} onChange={setPathway}>
              {desk.pathways.map((p) => <option key={p.key} value={p.key}>{p.title}</option>)}
            </Pick>
            <Pick text="Step" value={tier} onChange={setTier}>
              {steps.map((s) => <option key={s.tier} value={s.tier}>{s.label}</option>)}
            </Pick>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" style={{ ...quiet, flex: 1, opacity: squadId ? 0.4 : 1 }} disabled={!!squadId} onClick={() => run({ action: 'mark', playerId, pathway, tier, status: 'learning' }, 'Marked as learning.')}>Learning</button>
              <button type="button" style={{ ...primary, flex: 1, opacity: squadId ? 0.4 : 1 }} disabled={!!squadId} onClick={() => run({ action: 'mark', playerId, pathway, tier, status: 'secure' }, 'Marked as secure.')}>Secure</button>
            </div>
            {squadId && <p style={note}>A step is marked for one player. Clear the squad first.</p>}
          </Disclosure>
        </>
      )}

      <PlansToVerify items={desk.reviews ?? []} onChanged={() => { fetch('/api/academy/coach').then((r) => r.json()).then((again) => { if (again.players) setDesk(again); }); }} />
      <CoachPlanBuilder players={desk.buildPlayers ?? []} squads={desk.squads} />
      <CoachIqAssign players={desk.buildPlayers ?? []} />

      <Disclosure icon={UsersRound} title="New squad" hint="Group players to assign together">
        <label style={label}>Name<input value={squadName} maxLength={40} onChange={(e) => setSquadName(e.target.value)} style={field} /></label>
        {desk.players.map((p) => (
          <label key={p.id} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 44, fontSize: 16, cursor: 'pointer' }}>
            <input type="checkbox" style={{ width: 22, height: 22, accentColor: '#C6FF1A' }} checked={squadPlayers.includes(p.id)} onChange={(e) => setSquadPlayers((cur) => e.target.checked ? [...cur, p.id] : cur.filter((id) => id !== p.id))} />
            {p.name}
          </label>
        ))}
        <button type="button" style={primary} onClick={async () => { await run({ action: 'squad', name: squadName, playerIds: squadPlayers }, 'Squad saved.'); const again = await fetch('/api/academy/coach').then((r) => r.json()); if (again.players) setDesk(again); }}>Save squad</button>
      </Disclosure>
    </div>
  );
}
