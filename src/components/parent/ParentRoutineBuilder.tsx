'use client';

import { useState, useTransition } from 'react';
import { saveChildRoutine, tickChildRoutine } from '@/lib/actions/parent-routine';
import { ROUTINE_BLOCKS } from '@/lib/wellness/v1';

const NOTE = new Map(ROUTINE_BLOCKS.map((b) => [b.id, b]));

export function ParentRoutineBuilder({ childId, initialIds, initialTicks }: { childId: string; initialIds: string[]; initialTicks: string[] }) {
  const known = initialIds.filter((id) => NOTE.has(id));
  const [saved, setSaved] = useState<string[]>(known);
  const [draft, setDraft] = useState<string[]>(known.length ? known : ROUTINE_BLOCKS.slice(0, 4).map((b) => b.id));
  const [ticks, setTicks] = useState(new Set(initialTicks));
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <section style={{ display: 'grid', gap: 12 }} aria-label="My Routine">
      <h2 style={{ margin: 0, fontSize: 18 }}>Pre-match and pre-net checklist</h2>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
        {ROUTINE_BLOCKS.map((b) => (
          <li key={b.id}>
            <label style={{ display: 'flex', gap: 12, alignItems: 'center', minHeight: 48 }}>
              <input type="checkbox" checked={draft.includes(b.id)} onChange={() => setDraft((d) => (d.includes(b.id) ? d.filter((x) => x !== b.id) : [...d, b.id]))} />
              <span><strong>{b.title}</strong><br /><span style={{ fontSize: 13 }}>{b.note}</span></span>
            </label>
          </li>
        ))}
      </ul>
      <button type="button" disabled={pending} onClick={() => start(async () => { const r = await saveChildRoutine(childId, draft); if (!r.success) setMsg(r.error); else setSaved(draft); })} style={{ minHeight: 44, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, border: 0, borderRadius: 6 }}>
        Save routine
      </button>
      {saved.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 8 }}>
          {saved.map((id) => (
            <li key={id}>
              <label style={{ display: 'flex', gap: 12, alignItems: 'center', minHeight: 48 }}>
                <input type="checkbox" checked={ticks.has(id)} onChange={(e) => {
                  const on = e.target.checked;
                  setTicks((t) => { const n = new Set(t); if (on) n.add(id); else n.delete(id); return n; });
                  start(async () => { const r = await tickChildRoutine(childId, id, on); if (!r.success) setMsg(r.error); });
                }} />
                <span>{NOTE.get(id)?.title}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      {msg && <p role="alert">{msg}</p>}
    </section>
  );
}
