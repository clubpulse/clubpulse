'use client';
// A7 Practical: three coaching points, the common fault and fix, the drill and the note for the player's age band.
// Marking the practical done is the player's own tick; the score still has to come from a filmed clip.
import { useState } from 'react';
import Link from 'next/link';
import type { Lesson } from '@/lib/academy-v1/content';
import { BAND_LABELS, type Band } from '@/lib/academy-v1/rules';
import { Illustration, card, eyebrow, primaryButton, quietButton } from '@/components/academy/v1/ui';

export function PracticalClient({ lessonId, practical, band, alreadyDone }: { lessonId: string; practical: NonNullable<Lesson['practical']>; band: Band | null; alreadyDone: boolean }) {
  const [done, setDone] = useState(alreadyDone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function mark() {
    setBusy(true); setError(null);
    try {
      const res = await fetch('/api/academy/v1/progress', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lessonId, part: 'practical' }) });
      if (res.ok) setDone(true); else setError('Your progress could not be saved. Try again.');
    } catch { setError('You are offline. The drill is still here. Mark it done when you are back online.'); }
    setBusy(false);
  }
  const bandNote = band ? practical.bands[band] : null;
  return (
    <div style={{ display: 'grid', gap: 14 }} data-academy-screen="A7">
      <section style={{ ...card, display: 'grid', gap: 8 }}>
        <p style={eyebrow}>Three coaching points</p>
        <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 8, fontSize: 16, lineHeight: 1.5 }}>{practical.points.map((p) => <li key={p}>{p}</li>)}</ol>
      </section>
      <section style={{ ...card, display: 'grid', gap: 6 }}>
        <p style={eyebrow}>Common fault and fix</p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}><strong>Fault.</strong> {practical.fault}</p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}><strong>Fix.</strong> {practical.fix}</p>
      </section>
      <Illustration brief={practical.illustrationBrief} />
      <section style={{ ...card, display: 'grid', gap: 6 }} aria-label="Drill">
        <p style={eyebrow}>Drill</p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}><strong>Set-up.</strong> {practical.drill.setup}</p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}><strong>Reps.</strong> {practical.drill.reps}</p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}><strong>Progression.</strong> {practical.drill.progression}</p>
      </section>
      {bandNote && (
        <aside className="app-card app-cream" style={{ borderRadius: 16, padding: 16, background: '#F0E2BE', color: '#0A1024', fontSize: 15, lineHeight: 1.5 }}>
          <strong>For {BAND_LABELS[band!]}.</strong> {bandNote}
        </aside>
      )}
      {error && <p role="status" style={{ margin: 0, color: '#F0E2BE' }}>{error}</p>}
      {!done
        ? <button type="button" disabled={busy} onClick={mark} style={primaryButton} data-practical-done="false">I have done the drill</button>
        : <Link href={`/academy/lesson/${lessonId}/film`} style={primaryButton} data-practical-done="true">Film this in Analysis</Link>}
      <Link href={`/academy/lesson/${lessonId}`} style={quietButton}>Back to the lesson</Link>
    </div>
  );
}
