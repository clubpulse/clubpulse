import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { W } from '@/lib/wellness/v1';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { WellnessFrame, card, eyebrow } from '@/components/wellness/v1/WellnessFrame';
import { generalWarmup } from '@/lib/wellness/warmup-general';

export const metadata: Metadata = { title: 'Fitness | Wellness' };

export default async function FitnessPage() {
  const user = await requireUser();
  const access = await wellnessAccessFor(user.id, 'fitness_programme');
  if (!access.allowed) {
    if (access.reason === 'managed_by_parent') {
      const { ParentManagedNotice } = await import('@/components/wellness/v1/ParentManagedNotice');
      return <ParentManagedNotice current="fitness" />;
    }
    // A consented junior who is not yet old enough for the strength sessions can still see the general warm-up and
    // cool-down lines. Anyone else (no consent, withdrawn) sees only the notice.
    const warm = access.reason === 'age_restricted' || access.reason === 'age_unknown' ? await wellnessAccessFor(user.id, 'warmup_general') : null;
    if (!warm?.allowed) return <WellnessFrame current="fitness"><WellnessNotice decision={access} /></WellnessFrame>;
    const g = generalWarmup();
    return (
      <WellnessFrame current="fitness">
        <WellnessNotice decision={access} />
        <section style={{ ...card, display: 'grid', gap: 8 }} data-wellness-row="general-warmup">
          <h2 style={{ margin: 0, fontSize: 17 }}>General warm-up</h2>
          <p style={{ margin: 0, color: '#3d4440' }}>General preparation before cricket. Stop if anything feels sharp.</p>
          <ul style={{ margin: 0, paddingLeft: 20 }}>{g.warmups.map((w) => <li key={w}>{w}</li>)}</ul>
          <h2 style={{ margin: '8px 0 0', fontSize: 17 }}>General cool-down</h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>{g.cooldowns.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>
      </WellnessFrame>
    );
  }
  const f = W.fitness;
  return (
    <WellnessFrame current="fitness">
      <p style={{ margin: 0, color: '#3d4440' }}>{f.intro}</p>
      {f.sessions.map((s) => (
        <details key={s.id} style={{ ...card }} data-wellness-row={s.id}>
          <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 17, minHeight: 32 }}>{s.title} <span style={{ fontWeight: 500, color: '#3d4440' }}>{s.minutes} minutes</span></summary>
          <div style={{ display: 'grid', gap: 10, marginTop: 12 }}>
            <p style={{ margin: 0 }}><strong>Warm-up.</strong> {s.warmup}</p>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead><tr style={{ textAlign: 'left' }}><th style={{ padding: 6 }}>Exercise</th><th style={{ padding: 6 }}>Sets and reps</th><th style={{ padding: 6 }}>Coaching note</th></tr></thead>
                <tbody>{s.rows.map((r) => <tr key={r.exercise} style={{ borderTop: '1px solid rgba(16,18,17,0.12)' }}><td style={{ padding: 6 }}>{r.exercise}</td><td style={{ padding: 6 }}>{r.sets}</td><td style={{ padding: 6 }}>{r.note}</td></tr>)}</tbody>
              </table>
            </div>
            <p style={{ margin: 0 }}>{s.note}</p>
            <p style={{ margin: 0 }}><strong>Cool-down.</strong> {s.cooldown}</p>
          </div>
        </details>
      ))}
      <p style={{ ...eyebrow, textTransform: 'none', letterSpacing: 0, color: '#3d4440', fontWeight: 500 }}>{f.doneNote}</p>
    </WellnessFrame>
  );
}
