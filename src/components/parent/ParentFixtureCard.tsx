'use client';

import { useState } from 'react';
import { Car, Check, MapPin } from 'lucide-react';
import { cardStyle } from '@/components/community/ui';

export type ParentFixtureView = {
  id: string;
  match_date: string;
  opponent: string | null;
  venue: string | null;
  checkedIn: boolean;
  transport: boolean;
};

const quiet: React.CSSProperties = {
  minHeight: 44, borderRadius: 12, border: '1px solid rgba(255,255,255,0.35)', background: 'transparent',
  color: '#fff', fontWeight: 700, fontSize: 14, padding: '0 14px', cursor: 'pointer',
  display: 'inline-flex', alignItems: 'center', gap: 8,
};
const done: React.CSSProperties = { ...quiet, borderColor: 'rgba(198,255,26,0.45)', color: '#C6FF1A', cursor: 'default' };

export function ParentFixtureCard({ fixture }: { fixture: ParentFixtureView }) {
  const [checkedIn, setCheckedIn] = useState(fixture.checkedIn);
  const [transport, setTransport] = useState(fixture.transport);
  const [busy, setBusy] = useState<'checkin' | 'transport' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirm(kind: 'checkin' | 'transport') {
    if (busy) return;
    setBusy(kind); setError(null);
    try {
      const res = await fetch('/api/parent/fixtures', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fixtureId: fixture.id, kind }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof json.error === 'string' ? json.error : 'Could not save that.');
      if (kind === 'checkin') setCheckedIn(true);
      else setTransport(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save that.');
    } finally {
      setBusy(null);
    }
  }

  const when = new Date(`${fixture.match_date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  });

  return (
    <div style={{ ...cardStyle, marginBottom: 10, display: 'grid', gap: 12 }}>
      <div>
        <strong>{when}</strong>
        <p style={{ margin: '6px 0 0', opacity: 0.8 }}>
          {fixture.opponent ? `v ${fixture.opponent}` : 'Club session'}{fixture.venue ? ` at ${fixture.venue}` : ''}
        </p>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {checkedIn ? (
          <span style={done}><Check aria-hidden size={16} />Checked in</span>
        ) : (
          <button type="button" style={quiet} disabled={busy !== null} onClick={() => confirm('checkin')}>
            <MapPin aria-hidden size={16} />{busy === 'checkin' ? 'Saving...' : 'Check in'}
          </button>
        )}
        {transport ? (
          <span style={done}><Check aria-hidden size={16} />Matchday support confirmed</span>
        ) : (
          <button type="button" style={quiet} disabled={busy !== null} onClick={() => confirm('transport')}>
            <Car aria-hidden size={16} />{busy === 'transport' ? 'Saving...' : 'Confirm matchday support'}
          </button>
        )}
      </div>
      {error && <p role="alert" style={{ margin: 0, fontSize: 13, color: '#F0E2BE' }}>{error}</p>}
    </div>
  );
}
