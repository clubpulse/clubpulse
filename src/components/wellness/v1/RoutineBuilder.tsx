'use client';
// My Routine: pick blocks, or start from a ready-made routine. Saved to the account. Ticks save for the day.
import { useState, useTransition } from 'react';
import { saveMyRoutine, setChecklistTick } from '@/lib/actions/wellness';
import { ROUTINE_BLOCKS, W, routineBlockId } from '@/lib/wellness/v1';
import { card, eyebrow } from './WellnessFrame';

const NOTE = new Map(ROUTINE_BLOCKS.map((b) => [b.id, b]));
const btn = { minHeight: 44, borderRadius: 12, border: '1px solid rgba(255,255,255,0.3)', background: 'transparent', color: '#fff', fontWeight: 600, padding: '0 14px' } as const;

export function RoutineBuilder({ initialIds, initialTicks }: { initialIds: string[]; initialTicks: string[] }) {
  const known = initialIds.filter((id) => NOTE.has(id));
  const [saved, setSaved] = useState<string[]>(known);
  const [draft, setDraft] = useState<string[]>(known);
  const [editing, setEditing] = useState(known.length === 0);
  const [ticks, setTicks] = useState(new Set(initialTicks));
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const toggle = (id: string) => setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
  const move = (id: string, by: -1 | 1) => setDraft((d) => { const i = d.indexOf(id); const j = i + by; if (i < 0 || j < 0 || j >= d.length) return d; const n = [...d]; [n[i], n[j]] = [n[j], n[i]]; return n; });

  if (!editing && saved.length > 0) {
    return (
      <section style={{ ...card, display: 'grid', gap: 12 }} aria-label="My routine">
        <h2 style={eyebrow}>Today</h2>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {saved.map((id) => (
            <li key={id}>
              <label style={{ display: 'flex', gap: 12, alignItems: 'center', minHeight: 48 }}>
                <input type="checkbox" checked={ticks.has(id)} style={{ width: 22, height: 22, accentColor: '#C6FF1A' }} onChange={(e) => {
                  const on = e.target.checked;
                  setTicks((t) => { const n = new Set(t); if (on) n.add(id); else n.delete(id); return n; });
                  start(async () => { const r = await setChecklistTick(id, on); if (!r.success) setMsg(r.error); });
                }} />
                <span><strong>{NOTE.get(id)!.title}</strong><br /><span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>{NOTE.get(id)!.note}</span></span>
              </label>
            </li>
          ))}
        </ul>
        {msg && <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{msg}</p>}
        <button type="button" style={btn} onClick={() => { setDraft(saved); setEditing(true); }}>Change my routine</button>
      </section>
    );
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <section style={{ ...card, display: 'grid', gap: 10 }} aria-label="Start from a ready-made routine">
        <h2 style={eyebrow}>Start here</h2>
        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>{W.routine.empty}</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {W.routine.starters.map((s) => <button key={s.title} type="button" style={btn} onClick={() => setDraft(s.blocks.map(routineBlockId).filter((id) => NOTE.has(id)))}>{s.title}</button>)}
        </div>
      </section>
      <section style={{ ...card, display: 'grid', gap: 8 }} aria-label="Choose your blocks">
        <h2 style={eyebrow}>Your blocks</h2>
        {ROUTINE_BLOCKS.map((b) => {
          const at = draft.indexOf(b.id);
          return (
            <div key={b.id} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 48 }}>
              <button type="button" role="switch" aria-checked={at >= 0} aria-label={b.title} onClick={() => toggle(b.id)}
                style={{ width: 44, height: 28, borderRadius: 999, border: 0, background: at >= 0 ? '#C6FF1A' : 'rgba(255,255,255,0.2)', position: 'relative', flexShrink: 0 }}>
                <span style={{ position: 'absolute', top: 3, left: at >= 0 ? 19 : 3, width: 22, height: 22, borderRadius: 999, background: at >= 0 ? '#0A1024' : '#fff', transition: 'left 160ms ease' }} />
              </button>
              <span style={{ flex: 1 }}><strong>{b.title}</strong><br /><span style={{ fontSize: 13, color: 'rgba(255,255,255,0.75)' }}>{b.note}</span></span>
              {at >= 0 && <span style={{ display: 'flex', gap: 4 }}>
                <button type="button" aria-label={`Move ${b.title} up`} disabled={at === 0} onClick={() => move(b.id, -1)} style={{ ...btn, minHeight: 36, padding: '0 10px' }}>Up</button>
                <button type="button" aria-label={`Move ${b.title} down`} disabled={at === draft.length - 1} onClick={() => move(b.id, 1)} style={{ ...btn, minHeight: 36, padding: '0 10px' }}>Down</button>
              </span>}
            </div>
          );
        })}
      </section>
      {msg && <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{msg}</p>}
      <button type="button" disabled={pending || draft.length === 0} onClick={() => start(async () => {
        const r = await saveMyRoutine(draft);
        if (r.success) { setSaved(draft); setEditing(false); setMsg(null); } else setMsg(r.error);
      })} style={{ minHeight: 48, borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16 }}>Save my routine</button>
    </div>
  );
}
