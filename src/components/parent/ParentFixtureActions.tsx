'use client';

import { useState, type CSSProperties } from 'react';
import { Check, MapPin } from 'lucide-react';

const quiet: CSSProperties = {
  minHeight: 44, borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: 'transparent',
  color: '#fff', fontWeight: 700, fontSize: 14, padding: '0 14px', cursor: 'pointer',
};
const done: CSSProperties = { ...quiet, borderColor: '#C6FF1A', color: '#C6FF1A', cursor: 'default' };

export function ParentFixtureActions({
  fixtureId, checkedIn, transportConfirmed,
}: { fixtureId: string; checkedIn: boolean; transportConfirmed: boolean }) {
  const [inState, setIn] = useState(checkedIn);
  const [support, setSupport] = useState(transportConfirmed);
  const [busy, setBusy] = useState<'checkin' | 'transport' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirm(action: 'checkin' | 'transport') {
    if (busy) return;
    setBusy(action); setError(null);
    try {
      const res = await fetch('/api/parent/fixtures', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fixtureId, action }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof json.error === 'string' ? json.error : 'Could not save that.');
      if (action === 'checkin') setIn(true);
      else setSupport(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save that.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {inState ? (
          <span style={{ ...done, display: 'inline-flex', alignItems: 'center', gap: 6 }}><Check aria-hidden size={16} /> Checked in</span>
        ) : (
          <button type="button" style={quiet} disabled={busy !== null} onClick={() => confirm('checkin')}>
            {busy === 'checkin' ? 'Saving...' : 'Check in'}
          </button>
        )}
        {support ? (
          <span style={{ ...done, display: 'inline-flex', alignItems: 'center', gap: 6 }}><MapPin aria-hidden size={16} /> Matchday support confirmed</span>
        ) : (
          <button type="button" style={quiet} disabled={busy !== null} onClick={() => confirm('transport')}>
            {busy === 'transport' ? 'Saving...' : 'Confirm matchday support'}
          </button>
        )}
      </div>
      {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#F0E2BE' }}>{error}</p>}
    </div>
  );
}
