'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createPlanAction } from '@/lib/actions/academy';
import { ROLES } from '@/lib/academy/roles';

const field = { width: '100%', boxSizing: 'border-box', minHeight: 48, padding: '0 12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: '#0A1024', color: '#fff', fontSize: 15, fontFamily: 'inherit' } as const;
const label = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.78)' } as const;

export function PlanForm({ left, initialFocus = '' }: { left: number; initialFocus?: string }) {
  const [v, setV] = useState({ focus: initialFocus, role: 'new', sessions: 3, minutes: 30 });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const off = pending || left < 1;
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); start(async () => { setError(null); const r = await createPlanAction(v); if (r.ok) router.refresh(); else setError(r.error); }); }}
      aria-label="Plan builder"
      style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <h2 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, letterSpacing: '-0.01em' }}>Build a plan</h2>
      <label style={label}>What do you want to get better at?
        <input style={field} placeholder="For example, my front-foot defence" maxLength={200} value={v.focus} onChange={(e) => setV({ ...v, focus: e.target.value })} />
      </label>
      <label style={label}>Experience level
        <select style={field} value={v.role} onChange={(e) => setV({ ...v, role: e.target.value })}>{ROLES.map((r) => <option key={r} value={r}>{r === 'new' ? 'New to cricket' : r}</option>)}</select>
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
        <label style={label}>Sessions per week
          <select style={field} value={v.sessions} onChange={(e) => setV({ ...v, sessions: Number(e.target.value) })}>{[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} sessions</option>)}</select>
        </label>
        <label style={label}>Session length
          <select style={field} value={v.minutes} onChange={(e) => setV({ ...v, minutes: Number(e.target.value) })}>{[15, 30, 45].map((n) => <option key={n} value={n}>{n} minutes</option>)}</select>
        </label>
      </div>
      <button type="submit" disabled={off}
        style={{ width: '100%', minHeight: 52, border: 0, borderRadius: 999, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16, cursor: off ? 'not-allowed' : 'pointer', opacity: off ? 0.55 : 1 }}>
        {pending ? 'Making your plan' : 'Make my plan'}
      </button>
      <p style={{ margin: 0, fontSize: 13, textAlign: 'center', color: 'rgba(255,255,255,0.72)' }}>{left} plan{left === 1 ? '' : 's'} left this week</p>
      {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#F8509A' }}>{error}</p>}
    </form>
  );
}
