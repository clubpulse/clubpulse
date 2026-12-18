'use client';

// Report a concern, on the website: the same form as the phone (expo/app/report-concern.tsx). It posts to /api/safeguarding/report,
// which checks that any child named is this parent's own and files the report for the club's safeguarding lead.

import { useState } from 'react';

export const CONCERN_CATEGORIES: Array<[string, string]> = [
  ['welfare_concern', 'Welfare'], ['bullying', 'Bullying'], ['discrimination', 'Discrimination'],
  ['code_of_conduct', 'Behaviour'], ['injury', 'Injury'], ['other', 'Something else'],
];

const CREAM = '#F0E2BE';
const chip = (on: boolean, colour: string) => ({
  minHeight: 44, padding: '0 16px', borderRadius: 999, cursor: 'pointer', fontWeight: 700, fontSize: 14,
  border: `1px solid ${on ? colour : 'rgba(255,255,255,0.2)'}`, background: on ? colour : 'transparent', color: on ? '#0A1024' : '#fff',
}) as const;

export function ConcernForm({ kids }: { kids: Array<{ id: string; name: string }> }) {
  const [category, setCategory] = useState('welfare_concern');
  const [child, setChild] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [note, setNote] = useState('');

  async function send() {
    setState('busy'); setNote('');
    try {
      const res = await fetch('/api/safeguarding/report', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, description: text, ...(child ? { child } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setState('idle'); setNote(data.error ?? 'Could not send that.'); return; }
      setState('sent');
    } catch { setState('idle'); setNote('Could not send that.'); }
  }

  if (state === 'sent') {
    return (
      <div role="status" style={{ background: '#121A36', border: `1px solid ${CREAM}`, borderRadius: 14, padding: 16 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>Your concern has gone to the safeguarding lead.</div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)', marginTop: 6 }}>If a child is in immediate danger, call 999.</div>
      </div>
    );
  }
  const short = text.trim().length < 10;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div role="group" aria-label="What is this about" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {CONCERN_CATEGORIES.map(([k, label]) => (
          <button key={k} type="button" aria-pressed={category === k} onClick={() => setCategory(k)} style={chip(category === k, '#F8509A')}>{label}</button>
        ))}
      </div>
      {kids.length > 0 && (
        <div role="group" aria-label="About one of your children" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ width: '100%', fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>About one of your children? (optional)</span>
          {kids.map((k) => (
            <button key={k.id} type="button" aria-pressed={child === k.id} onClick={() => setChild(child === k.id ? null : k.id)} style={chip(child === k.id, '#FFFFFF')}>{k.name}</button>
          ))}
        </div>
      )}
      <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: 'rgba(255,255,255,0.78)' }}>
        What happened?
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} maxLength={2000}
          style={{ width: '100%', boxSizing: 'border-box', padding: 12, borderRadius: 12, background: '#121A36', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: 15, fontFamily: "'Inter', sans-serif" }} />
      </label>
      {note && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#F8509A' }}>{note}</p>}
      <button type="button" onClick={send} disabled={state === 'busy' || short}
        style={{ alignSelf: 'flex-start', minHeight: 50, padding: '0 24px', borderRadius: 999, border: 'none', background: CREAM, color: '#0A1024', fontWeight: 800, fontSize: 15, cursor: state === 'busy' || short ? 'not-allowed' : 'pointer', opacity: state === 'busy' || short ? 0.5 : 1 }}>
        {state === 'busy' ? 'Sending' : 'Send to safeguarding lead'}
      </button>
    </div>
  );
}
