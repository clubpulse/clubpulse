'use client';
// A0b: before the first film, a parent or guardian says yes (players under 13). Asked once; clips stay private to the
// player and their linked coach.
import { useState } from 'react';
import Link from 'next/link';
import { Glyph } from '@/components/icons/Glyph';

export function ConsentForm({ onDone, notNowHref }: { onDone: () => void; notNowHref: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setError(null);
    const res = await fetch('/api/academy/v1/consent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ guardianName: name, guardianContact: contact, method: 'on_device' }) });
    setBusy(false);
    if (!res.ok) return setError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? 'Could not save that.');
    onDone();
  }
  const input = { minHeight: 48, borderRadius: 12, border: '1px solid rgba(255,255,255,0.3)', background: '#0A1024', color: '#fff', padding: '0 14px', fontSize: 16 } as const;
  return (
    <section aria-label="A grown-up needs to say yes" data-academy-screen="A0b" style={{ background: '#121A36', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 16, padding: 16, display: 'grid', gap: 12 }}>
      <Glyph e="shield" size={32} />
      <h2 style={{ margin: 0, fontSize: 20 }}>A grown-up needs to say yes before you film.</h2>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: 'rgba(255,255,255,0.85)' }}>
        Your clips stay private. Only you and your linked coach can see them. A parent or guardian only has to say yes once.
      </p>
      {!open ? (
        <div style={{ display: 'grid', gap: 8 }}>
          <button type="button" onClick={() => setOpen(true)} style={{ minHeight: 48, borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16 }}>Ask a grown-up</button>
          <Link href={notNowHref} style={{ minHeight: 48, display: 'grid', placeItems: 'center', borderRadius: 12, border: '1px solid rgba(255,255,255,0.3)', color: '#fff', textDecoration: 'none', fontWeight: 700 }}>Not now</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          <label style={{ display: 'grid', gap: 4, fontSize: 14 }}>Grown-up&apos;s name
            <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" style={input} /></label>
          <label style={{ display: 'grid', gap: 4, fontSize: 14 }}>Grown-up&apos;s email or phone
            <input value={contact} onChange={(e) => setContact(e.target.value)} autoComplete="off" style={input} /></label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.4 }}>
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 22, height: 22, marginTop: 2 }} />
            I am this player&apos;s parent or guardian. I say yes to filming for the Academy. Clips stay private to the player and their linked coach.
          </label>
          {error && <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{error}</p>}
          <button type="button" disabled={busy || !agree || name.trim().length < 2 || contact.trim().length < 3} onClick={save}
            style={{ minHeight: 48, borderRadius: 12, border: 0, background: agree ? '#C6FF1A' : 'rgba(255,255,255,0.2)', color: '#0A1024', fontWeight: 800, fontSize: 16 }}>Say yes</button>
        </div>
      )}
    </section>
  );
}
