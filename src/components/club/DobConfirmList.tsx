'use client';

import { useState, useTransition } from 'react';
import { confirmDobAction } from '@/lib/actions/dob-confirmation';
import type { DobCandidate } from '@/lib/admin/dob-confirmation';
import '@/components/phase09c/p9c.css';

export default function DobConfirmList({ items, confirmed, error }: { items: DobCandidate[]; confirmed: number; error?: string }) {
  const [left, setLeft] = useState(items);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fmt = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

  return (
    <section className="p9c">
      <h3 className="p9c-h2" style={{ margin: 0 }}>Confirm dates of birth ({left.length} to check)</h3>
      <p className="p9c-muted">
        A date of birth is typed in by the family. Check each one against what the club holds (the registration form, for example) and confirm it only if it matches. {confirmed} already confirmed.
      </p>
      {error && <p className="p9c-plate p9c-note" role="alert">{error}</p>}
      {msg && <p className="p9c-status" data-kind="ok" role="status">{msg}</p>}
      {left.length === 0 && !error && <p className="p9c-plate p9c-note">Nothing waiting.</p>}
      <ul className="p9c-list">
        {left.map((c) => (
          <li key={c.userId} className="p9c-row" style={{ ['--k' as string]: '#fbbf24', padding: '10px 14px', display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13 }}>{c.name} · born {fmt(c.dob)} (age {c.age}){c.markedJunior ? ' · marked junior' : ''}</span>
            <button type="button" className="p9c-btn sm ok" disabled={pending} onClick={() => start(async () => {
              const r = await confirmDobAction(c.userId, c.dob);
              if (r.success) { setLeft((l) => l.filter((x) => x.userId !== c.userId)); setMsg(r.message ?? 'Confirmed.'); } else setMsg(r.error ?? 'Could not confirm.');
            })}>Confirm</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
