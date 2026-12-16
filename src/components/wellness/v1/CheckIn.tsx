'use client';
// Overview check-in: Sleep, Mood, Soreness and Stress, 1 to 5. Nothing else is asked. One tip, chosen by the lowest score.
import { useState, useTransition } from 'react';
import { saveReadiness } from '@/lib/actions/wellness';
import { tipFor, validCheckIn, type CheckIn as Scores } from '@/lib/academy-v1/rules';
import { W, tipText } from '@/lib/wellness/v1';
import { card, eyebrow } from './WellnessFrame';

export function CheckIn({ initial }: { initial: Scores | null }) {
  const [saved, setSaved] = useState<Scores | null>(initial);
  const [editing, setEditing] = useState(!initial);
  const [scores, setScores] = useState<Partial<Scores>>(initial ?? {});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    if (!validCheckIn(scores)) return setError('Choose a score from 1 to 5 for each line.');
    setError(null);
    start(async () => {
      const res = await saveReadiness({ ...scores });
      if (!res.success) return setError(res.error);
      setSaved(scores as Scores);
      setEditing(false);
    });
  }

  return (
    <section aria-label="Check-in" style={{ ...card, display: 'grid', gap: 14 }}>
      <h2 style={eyebrow}>Check-in</h2>
      <p style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{W.overview.intro}</p>
      {editing ? (
        <>
          {W.overview.checkins.map((f) => (
            <fieldset key={f.key} style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 6 }}>
              <legend style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{f.label}</legend>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }} role="radiogroup" aria-label={f.label}>
                {[1, 2, 3, 4, 5].map((n) => {
                  const on = scores[f.key as keyof Scores] === n;
                  return (
                    <button key={n} type="button" role="radio" aria-checked={on} onClick={() => setScores((s) => ({ ...s, [f.key]: n }))}
                      style={{ minHeight: 44, borderRadius: 12, border: `1px solid ${on ? '#C6FF1A' : 'rgba(255,255,255,0.18)'}`, background: on ? '#C6FF1A' : 'transparent', color: on ? '#0A1024' : '#fff', fontWeight: 700, fontSize: 16 }}>{n}</button>
                  );
                })}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'rgba(255,255,255,0.72)' }}><span>{f.low}</span><span>{f.high}</span></div>
            </fieldset>
          ))}
          {error && <p role="alert" style={{ margin: 0, color: '#F8509A' }}>{error}</p>}
          <button type="button" disabled={pending} onClick={submit} style={{ minHeight: 48, borderRadius: 12, border: 0, background: '#C6FF1A', color: '#0A1024', fontWeight: 800, fontSize: 16 }}>Save check-in</button>
        </>
      ) : saved && (
        <>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }} data-wellness-tip>{tipText(tipFor(saved))}</p>
          <button type="button" onClick={() => setEditing(true)} style={{ alignSelf: 'start', background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', color: '#fff', borderRadius: 999, padding: '8px 14px', fontWeight: 600 }}>Change today&apos;s check-in</button>
        </>
      )}
    </section>
  );
}
