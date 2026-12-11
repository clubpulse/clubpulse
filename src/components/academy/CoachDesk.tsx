'use client';

import { useEffect, useState } from 'react';

type Player = { id: string; name: string };
type Lesson = { id: string; title: string; track: string };
type Step = { tier: string; label: string; title: string };
type Desk = {
  players: Player[];
  lessons: Lesson[];
  pathways: Array<{ key: string; title: string; steps: Step[] }>;
  squads: Array<{ id: string; name: string; playerIds: string[] }>;
};

async function post(body: object) {
  const res = await fetch('/api/academy/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error ?? 'Could not save that.');
  return json;
}

export function CoachDesk() {
  const [desk, setDesk] = useState<Desk | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState('');
  const [squadId, setSquadId] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [note, setNote] = useState('');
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

  if (!desk && !error) return <p>Loading…</p>;
  if (!desk) return <p role="alert">{error}</p>;
  const steps = desk.pathways.find((p) => p.key === pathway)?.steps ?? [];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <p>Pick one player, or a squad, then do one thing.</p>
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <label>Player
        <select value={playerId} onChange={(e) => { setPlayerId(e.target.value); setSquadId(''); }} style={{ display: 'block', marginTop: 4, width: '100%' }}>
          {desk.players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      {desk.squads.length > 0 && (
        <label>Or a squad
          <select value={squadId} onChange={(e) => setSquadId(e.target.value)} style={{ display: 'block', marginTop: 4, width: '100%' }}>
            <option value="">No squad</option>
            {desk.squads.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.playerIds.length})</option>)}
          </select>
        </label>
      )}
      {desk.players.length === 0 && <p>No players yet. A player needs to be in your club, or to have a confirmed session with you.</p>}

      <details>
        <summary>Assign a lesson</summary>
        <label>Lesson
          <select value={lessonId} onChange={(e) => setLessonId(e.target.value)} style={{ display: 'block', width: '100%' }}>
            {desk.lessons.map((l) => <option key={l.id} value={l.id}>{l.track}: {l.title}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => run({ action: 'assign', kind: 'lesson', lessonId, ...target() }, 'Lesson assigned.')}>Assign</button>
      </details>

      <details>
        <summary>Send your practice plan</summary>
        <p>Sends the plan you made most recently.</p>
        <button type="button" onClick={() => run({ action: 'assign', kind: 'plan', ...target() }, 'Plan sent.')}>Send plan</button>
      </details>

      <details>
        <summary>Leave a note</summary>
        <label>Note <input value={note} maxLength={280} onChange={(e) => setNote(e.target.value)} style={{ display: 'block', width: '100%' }} /></label>
        <label>One focus <input value={focus} maxLength={120} onChange={(e) => setFocus(e.target.value)} style={{ display: 'block', width: '100%' }} /></label>
        <button type="button" disabled={!!squadId} onClick={() => run({ action: 'feedback', playerId, lessonId, note, focus }, 'Note saved.')}>Save note</button>
        {squadId && <p>A note is for one player. Clear the squad first.</p>}
      </details>

      <details>
        <summary>Mark a pathway step</summary>
        <label>Pathway
          <select value={pathway} onChange={(e) => setPathway(e.target.value)}>
            {desk.pathways.map((p) => <option key={p.key} value={p.key}>{p.title}</option>)}
          </select>
        </label>
        <label> Step
          <select value={tier} onChange={(e) => setTier(e.target.value)}>
            {steps.map((s) => <option key={s.tier} value={s.tier}>{s.label}</option>)}
          </select>
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button type="button" disabled={!!squadId} onClick={() => run({ action: 'mark', playerId, pathway, tier, status: 'learning' }, 'Marked as learning.')}>Learning</button>
          <button type="button" disabled={!!squadId} onClick={() => run({ action: 'mark', playerId, pathway, tier, status: 'secure' }, 'Marked as secure.')}>Secure</button>
        </div>
      </details>

      <details>
        <summary>New squad</summary>
        <label>Name <input value={squadName} maxLength={40} onChange={(e) => setSquadName(e.target.value)} style={{ display: 'block', width: '100%' }} /></label>
        {desk.players.map((p) => (
          <label key={p.id} style={{ display: 'block' }}>
            <input type="checkbox" checked={squadPlayers.includes(p.id)} onChange={(e) => setSquadPlayers((cur) => e.target.checked ? [...cur, p.id] : cur.filter((id) => id !== p.id))} /> {p.name}
          </label>
        ))}
        <button type="button" onClick={async () => { await run({ action: 'squad', name: squadName, playerIds: squadPlayers }, 'Squad saved.'); const again = await fetch('/api/academy/coach').then((r) => r.json()); if (again.players) setDesk(again); }}>Save squad</button>
      </details>
    </div>
  );
}
