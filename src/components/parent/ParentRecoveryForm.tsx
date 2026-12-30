'use client';

import { useState, useTransition } from 'react';
import { saveChildRecovery } from '@/lib/actions/parent-routine';

export function ParentRecoveryForm({ childId }: { childId: string }) {
  const [activity, setActivity] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      start(async () => {
        const r = await saveChildRecovery(childId, { activity, soreness: null, notes: null });
        setMsg(r.success ? 'Saved for today.' : r.error);
      });
    }} style={{ display: 'grid', gap: 8 }}>
      <label>
        What they did today
        <input value={activity} onChange={(e) => setActivity(e.target.value)} maxLength={120} style={{ display: 'block', width: '100%', minHeight: 44, marginTop: 6 }} />
      </label>
      <button type="submit" disabled={pending} style={{ minHeight: 44, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, border: 0, borderRadius: 6 }}>Save today</button>
      {msg && <p role="status">{msg}</p>}
    </form>
  );
}
