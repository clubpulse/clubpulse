'use client';
// Asked once, on the first Academy or Wellness visit that needs it. Whole years, saved to the profile, changeable in Profile.
import { useState } from 'react';
import { bandForAge, BAND_LABELS, MAX_AGE, MIN_AGE } from '@/lib/academy-v1/rules';

export function AgeStep({ onSaved }: { onSaved?: () => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const age = Number(value);
  const band = value && Number.isInteger(age) ? bandForAge(age) : null;
  async function save() {
    setBusy(true); setError(null);
    const res = await fetch('/api/profile/age', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ age }) });
    setBusy(false);
    if (!res.ok) return setError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? 'Could not save your age.');
    onSaved ? onSaved() : window.location.reload();
  }
  return (
    <section aria-label="Your age" style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16, display: 'grid', gap: 12 }}>
      <h2 style={{ margin: 0, fontSize: 18 }}>How old are you?</h2>
      <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Your age in years. It shows you the right drills and the right bowling limits. You can change it in Profile.</p>
      <input inputMode="numeric" pattern="[0-9]*" aria-label="Age in years" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 2))} placeholder={`${MIN_AGE} to ${MAX_AGE}`}
        style={{ minHeight: 48, borderRadius: 12, border: '1px solid rgba(255,255,255,0.3)', background: '#0A1024', color: '#fff', padding: '0 14px', fontSize: 18 }} />
      {band && <p style={{ margin: 0, fontSize: 14 }}>Your group: <strong>{BAND_LABELS[band]}</strong></p>}
      {error && <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{error}</p>}
      <button type="button" disabled={!band || busy} onClick={save} style={{ minHeight: 48, borderRadius: 12, border: 0, background: band ? '#C6FF1A' : 'rgba(255,255,255,0.2)', color: '#0A1024', fontWeight: 800, fontSize: 16 }}>Confirm</button>
    </section>
  );
}
