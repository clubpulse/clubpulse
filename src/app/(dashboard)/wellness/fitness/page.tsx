import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { W } from '@/lib/wellness/v1';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { WellnessFrame, card, eyebrow } from '@/components/wellness/v1/WellnessFrame';

export const metadata: Metadata = { title: 'Fitness | Wellness' };

export default async function FitnessPage() {
  const user = await requireUser();
  const access = await wellnessAccessFor(user.id, 'fitness_programme');
  if (!access.allowed) return <WellnessFrame current="fitness"><WellnessNotice decision={access} /></WellnessFrame>;
  const f = W.fitness;
  return (
    <WellnessFrame current="fitness">
      <p style={{ margin: 0, color: 'rgba(255,255,255,0.8)' }}>{f.intro}</p>
      {f.sessions.map((s) => (
        <details key={s.id} style={{ ...card }} data-wellness-row={s.id}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 17, minHeight: 32 }}>{s.title} <span style={{ fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>{s.minutes} minutes</span></summary>
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            <p style={{ margin: 0 }}><strong>Warm-up.</strong> {s.warmup}</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead><tr style={{ textAlign: 'left' }}><th style={{ padding: 6 }}>Exercise</th><th style={{ padding: 6 }}>Sets and reps</th><th style={{ padding: 6 }}>Coaching note</th></tr></thead>
                <tbody>{s.rows.map((r) => <tr key={r.exercise} style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}><td style={{ padding: 6 }}>{r.exercise}</td><td style={{ padding: 6 }}>{r.sets}</td><td style={{ padding: 6 }}>{r.note}</td></tr>)}</tbody>
              </table>
            </div>
            <p style={{ margin: 0 }}>{s.note}</p>
            <p style={{ margin: 0 }}><strong>Cool-down.</strong> {s.cooldown}</p>
          </div>
        </details>
      ))}
      <p style={{ ...eyebrow, textTransform: 'none', letterSpacing: 0, color: 'rgba(255,255,255,0.75)', fontWeight: 500 }}>{f.doneNote}</p>
    </WellnessFrame>
  );
}
