'use client';

// For coaches: build an AI plan for a linked player or squad, edit it, and approve it; and a queue of plans players have
// sent to be verified. Every call goes to /api/academy/coach, which checks the coach is linked to each player.

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CircleAlert, ClipboardCheck, Lightbulb, Sparkles } from 'lucide-react';
import { Disclosure } from '@/components/ui/Disclosure';
import { ROLES } from '@/lib/academy/roles';
import { IQ_BITES, IQ_PILLARS, PILLAR_TITLE, bitesIn } from '@/lib/academy/cricket-iq';
import { area, card, field, label, note, postJson, primary, quiet } from '@/components/academy/plan-ui';

type Day = { day: number; title: string; minutes: number; activity: string; lessonId: string | null; lessonTitle: string | null };
type Plan = { summary: string; days: Day[]; gameNote?: string | null };
export type BuilderPlayer = { id: string; name: string };
export type BuilderSquad = { id: string; name: string; playerIds: string[] };
export type ReviewPlan = { id: string; playerId: string; playerName: string; focus: string; sessions: number; minutes: number; plan: Plan; requestedAt: string; fromAi: boolean };

const EXPERIENCE = [
  { key: 'beginner', label: 'Beginner' },
  { key: 'improving', label: 'Improving' },
  { key: 'experienced', label: 'Experienced' },
];

/** Keep a stored id only while it is still in the list; otherwise take the first remaining option. */
function keepId(current: string, items: { id: string }[]) {
  return items.some((item) => item.id === current) ? current : (items[0]?.id ?? '');
}

function DayEditor({ days, onChange }: { days: Day[]; onChange: (days: Day[]) => void }) {
  const set = (i: number, patch: Partial<Day>) => onChange(days.map((d, n) => (n === i ? { ...d, ...patch } : d)));
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      {days.map((d, i) => (
        <div key={d.day} style={{ ...card, padding: 12, display: 'grid', gap: 8 }}>
          <strong style={{ fontSize: 13, letterSpacing: '0.06em', color: '#2DD4BF' }}>DAY {d.day} · {d.minutes} MIN</strong>
          <label style={label}>Title<input style={field} maxLength={60} value={d.title} onChange={(e) => set(i, { title: e.target.value })} /></label>
          <label style={label}>What to do<textarea style={area} maxLength={500} value={d.activity} onChange={(e) => set(i, { activity: e.target.value })} /></label>
        </div>
      ))}
    </div>
  );
}

export function CoachPlanBuilder({ players, squads }: { players: BuilderPlayer[]; squads: BuilderSquad[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<'player' | 'squad'>('player');
  const [playerId, setPlayerId] = useState(players[0]?.id ?? '');
  const [squadId, setSquadId] = useState(squads[0]?.id ?? '');
  const playerPick = keepId(playerId, players);
  const squadPick = keepId(squadId, squads);
  const [focus, setFocus] = useState('');
  const [role, setRole] = useState('all-rounder');
  const [experience, setExperience] = useState('improving');
  const [sessions, setSessions] = useState(3);
  const [minutes, setMinutes] = useState(30);
  const [guidance, setGuidance] = useState('');
  const [preview, setPreview] = useState<{ plan: Plan; fromAi: boolean; players: number } | null>(null);
  const [coachNote, setCoachNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const target = mode === 'squad' ? { squadId: squadPick } : { playerId: playerPick };
  const request = { ...target, focus, role, sessions, minutes, experience, guidance };
  const ready = focus.trim().length >= 3 && (mode === 'squad' ? !!squadPick : !!playerPick);

  async function build() {
    setBusy(true); setError(null); setDone(null);
    try { setPreview(await postJson('/api/academy/coach', { action: 'build_plan', ...request })); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not build the plan.'); }
    finally { setBusy(false); }
  }
  async function approve() {
    if (!preview) return;
    setBusy(true); setError(null);
    try {
      const res = await postJson('/api/academy/coach', { action: 'approve_plan', ...request, plan: preview.plan, fromAi: preview.fromAi, coachNote });
      setDone(`Plan verified and sent to ${res.count} player${res.count === 1 ? '' : 's'}.`);
      setPreview(null); setCoachNote(''); setFocus('');
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save the plan.'); }
    finally { setBusy(false); }
  }

  if (players.length === 0) {
    return (
      <div data-coach-plan-builder style={{ ...card, display: 'grid', gap: 6 }}>
        <strong style={{ fontSize: 17 }}>AI Coach Plan Builder</strong>
        <p style={note}>You can build plans for players you are linked to through a squad or a confirmed session.</p>
      </div>
    );
  }

  return (
    <div data-coach-plan-builder style={{ display: 'grid', gap: 12 }}>
      <Disclosure icon={Sparkles} title="AI Coach Plan Builder" hint="Build, edit and approve a plan for a player or squad">
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" aria-pressed={mode === 'player'} style={{ ...(mode === 'player' ? primary : quiet), flex: 1 }} onClick={() => setMode('player')}>One player</button>
          <button type="button" aria-pressed={mode === 'squad'} disabled={squads.length === 0} style={{ ...(mode === 'squad' ? primary : quiet), flex: 1, opacity: squads.length === 0 ? 0.4 : 1 }} onClick={() => setMode('squad')}>Squad</button>
        </div>
        {mode === 'player' ? (
          <label style={label}>Player
            <select style={field} value={playerPick} onChange={(e) => setPlayerId(e.target.value)}>{players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </label>
        ) : (
          <label style={label}>Squad
            <select style={field} value={squadPick} onChange={(e) => setSquadId(e.target.value)}>{squads.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.playerIds.length})</option>)}</select>
          </label>
        )}
        <label style={label}>Focus<input style={field} maxLength={200} placeholder="For example, playing spin" value={focus} onChange={(e) => setFocus(e.target.value)} /></label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
          <label style={label}>Player type
            <select style={field} value={role} onChange={(e) => setRole(e.target.value)}>{ROLES.map((r) => <option key={r} value={r}>{r === 'new' ? 'New to cricket' : r}</option>)}</select>
          </label>
          <label style={label}>Experience
            <select style={field} value={experience} onChange={(e) => setExperience(e.target.value)}>{EXPERIENCE.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select>
          </label>
          <label style={label}>Sessions a week
            <select style={field} value={sessions} onChange={(e) => setSessions(Number(e.target.value))}>{[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}</select>
          </label>
          <label style={label}>Session length
            <select style={field} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>{[15, 30, 45].map((n) => <option key={n} value={n}>{n} minutes</option>)}</select>
          </label>
        </div>
        <label style={label}>Guidance for the AI (optional)<textarea style={area} maxLength={500} value={guidance} onChange={(e) => setGuidance(e.target.value)} placeholder="Anything you want the week to cover" /></label>
        <button type="button" style={{ ...primary, opacity: busy || !ready ? 0.55 : 1 }} disabled={busy || !ready} onClick={build}>{busy && !preview ? 'Building' : 'Build AI coach plan'}</button>
      </Disclosure>

      {error && <p role="alert" style={{ ...card, margin: 0, display: 'flex', gap: 10, alignItems: 'center', borderColor: '#F8509A' }}><CircleAlert aria-hidden size={20} color="#F8509A" />{error}</p>}
      {done && <p role="status" style={{ ...card, margin: 0, display: 'flex', gap: 10, alignItems: 'center', borderColor: '#C6FF1A' }}><Check aria-hidden size={20} color="#C6FF1A" />{done}</p>}

      {preview && (
        <section aria-label="Plan preview" style={{ ...card, display: 'grid', gap: 12 }}>
          <div>
            <p style={{ ...note, textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700, fontSize: 12 }}>Preview, for {preview.players} player{preview.players === 1 ? '' : 's'}</p>
            <label style={{ ...label, marginTop: 8 }}>Summary
              <textarea style={area} maxLength={300} value={preview.plan.summary} onChange={(e) => setPreview({ ...preview, plan: { ...preview.plan, summary: e.target.value } })} />
            </label>
          </div>
          <DayEditor days={preview.plan.days} onChange={(days) => setPreview({ ...preview, plan: { ...preview.plan, days } })} />
          <label style={label}>Your note to the player<textarea style={area} maxLength={500} value={coachNote} onChange={(e) => setCoachNote(e.target.value)} /></label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" style={{ ...primary, flex: 1, opacity: busy ? 0.55 : 1 }} disabled={busy} onClick={approve}>{busy ? 'Saving' : 'Approve & assign'}</button>
            <button type="button" style={{ ...quiet, flex: 1 }} disabled={busy} onClick={build}>Build again</button>
          </div>
        </section>
      )}
    </div>
  );
}

function ReviewCard({ item, onChanged }: { item: ReviewPlan; onChanged: () => void }) {
  const [days, setDays] = useState<Day[]>(item.plan.days);
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function act(action: 'verify_plan' | 'request_changes') {
    setBusy(true); setError(null);
    try {
      await postJson('/api/academy/coach', {
        action, planId: item.id, note: noteText,
        ...(action === 'verify_plan' ? { edits: days.map((d) => ({ day: d.day, title: d.title, activity: d.activity })) } : {}),
      });
      onChanged();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save that.'); }
    finally { setBusy(false); }
  }

  return (
    <article data-review-plan={item.id} style={{ ...card, display: 'grid', gap: 10 }}>
      <div>
        <strong style={{ fontSize: 16 }}>{item.playerName}</strong>
        <p style={note}>{item.focus} · {item.sessions} sessions of {item.minutes} minutes{item.fromAi ? ' · AI plan' : ' · Library plan'}</p>
      </div>
      <p style={note}>{item.plan.summary}</p>
      <button type="button" style={quiet} aria-expanded={open} onClick={() => setOpen((v) => !v)}>{open ? 'Hide the days' : 'Open the days'}</button>
      {open && <DayEditor days={days} onChange={setDays} />}
      <label style={label}>Your note (needed to request changes)<textarea style={area} maxLength={500} value={noteText} onChange={(e) => setNoteText(e.target.value)} /></label>
      {error && <p role="alert" style={{ ...note, color: '#F8509A' }}>{error}</p>}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" style={{ ...primary, flex: 1, opacity: busy ? 0.55 : 1 }} disabled={busy} onClick={() => act('verify_plan')}>Verify plan</button>
        <button type="button" style={{ ...quiet, flex: 1, opacity: busy || noteText.trim().length < 3 ? 0.55 : 1 }} disabled={busy || noteText.trim().length < 3} onClick={() => act('request_changes')}>Request changes</button>
      </div>
    </article>
  );
}

export function PlansToVerify({ items, onChanged }: { items: ReviewPlan[]; onChanged?: () => void }) {
  const router = useRouter();
  const changed = () => { if (onChanged) onChanged(); else router.refresh(); };
  return (
    <section data-plans-to-verify aria-label="Plans to verify" style={{ display: 'grid', gap: 10 }}>
      <h2 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
        <ClipboardCheck aria-hidden size={20} color="#C6FF1A" />Plans to verify
      </h2>
      {items.length === 0 ? <p style={note}>Nothing is waiting for you.</p> : items.map((item) => <ReviewCard key={item.id} item={item} onChanged={changed} />)}
    </section>
  );
}

/** Linked coaches set any Cricket IQ bite for a player they coach, with an optional short note. */
export function CoachIqAssign({ players }: { players: BuilderPlayer[] }) {
  const [playerId, setPlayerId] = useState(players[0]?.id ?? '');
  const playerPick = keepId(playerId, players);
  const [biteId, setBiteId] = useState(IQ_BITES[0].id);
  const [noteText, setNoteText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function send() {
    setBusy(true); setError(null); setDone(null);
    try {
      await postJson('/api/academy/iq', { action: 'assign', playerId: playerPick, biteId, note: noteText });
      setDone('Set for your player.'); setNoteText('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not set that.'); }
    finally { setBusy(false); }
  }

  return (
    <Disclosure icon={Lightbulb} title="Set a Cricket IQ bite" hint="Pick a short read for one of your players">
      {players.length === 0 ? (
        <p style={note}>Once a player is linked to you, you can set them a bite here.</p>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          <label style={label}>Player
            <select style={field} value={playerPick} onChange={(e) => setPlayerId(e.target.value)}>
              {players.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <label style={label}>Bite
            <select style={field} value={biteId} onChange={(e) => setBiteId(e.target.value)}>
              {IQ_PILLARS.map((pl) => (
                <optgroup key={pl} label={PILLAR_TITLE[pl]}>
                  {bitesIn(pl).map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
                </optgroup>
              ))}
            </select>
          </label>
          <label style={label}>Short note (optional)
            <input style={field} maxLength={200} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
          </label>
          <button type="button" style={{ ...primary, opacity: busy || !playerPick ? 0.5 : 1 }} disabled={busy || !playerPick} onClick={send}>Set this bite</button>
          {error && <p role="alert" style={{ ...note, color: '#F8509A' }}>{error}</p>}
          {done && <p role="status" style={note}>{done}</p>}
        </div>
      )}
    </Disclosure>
  );
}
