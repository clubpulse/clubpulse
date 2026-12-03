'use client';

// A junior shares their progress with a parent. This calls the existing home route, not the Community feed.

import { useState } from 'react';

export function ShareParentButton() {
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [note, setNote] = useState('');

  const share = async () => {
    setState('busy');
    try {
      const res = await fetch('/api/home/share-parent', { method: 'POST' });
      const json = await res.json().catch(() => null) as { error?: string; already?: boolean } | null;
      if (!res.ok) throw new Error(typeof json?.error === 'string' ? json.error : 'Could not share just now.');
      setNote(json?.already ? 'Already shared today. Come back tomorrow.' : 'Shared with your parent.');
      setState('done');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'Could not share just now.');
      setState('error');
    }
  };

  return (
    <div style={{ marginTop: 22 }}>
      <button type="button" className="mg-btn" onClick={share} disabled={state === 'busy' || state === 'done'} style={state === 'busy' || state === 'done' ? { opacity: 0.6 } : undefined}>
        {state === 'busy' ? 'Sharing…' : 'Share with parent'}
      </button>
      {note && <p role="status" style={{ margin: '12px 0 0', fontSize: 14, color: state === 'error' ? '#F87171' : 'rgba(255,255,255,0.74)' }}>{note}</p>}
    </div>
  );
}
