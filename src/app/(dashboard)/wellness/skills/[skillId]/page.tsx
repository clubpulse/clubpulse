import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { W } from '@/lib/wellness/v1';
import { wellnessAccessFor } from '@/lib/wellness/eligibility-server';
import { WellnessNotice } from '@/components/wellness/v1/WellnessNotice';
import { WellnessFrame, card, eyebrow } from '@/components/wellness/v1/WellnessFrame';

export const metadata: Metadata = { title: 'Mental Skills | Wellness' };

export default async function SkillPage({ params }: { params: Promise<{ skillId: string }> }) {
  const user = await requireUser();
  const access = await wellnessAccessFor(user.id, 'mental_skills');
  if (!access.allowed) return <WellnessFrame current="skills"><WellnessNotice decision={access} /></WellnessFrame>;
  const { skillId } = await params;
  const m = W.mental.find((x) => x.id === `wellness.mental.${skillId}`);
  if (!m) notFound();
  return (
    <WellnessFrame current="skills" back={{ href: '/wellness/skills', label: 'Mental Skills' }}>
      <h2 style={{ margin: 0, fontSize: 22 }}>{m.title}</h2>
      <section style={{ ...card, display: 'grid', gap: 10 }}>
        <h3 style={eyebrow}>What it is</h3><p style={{ margin: 0 }}>{m.what}</p>
        <h3 style={eyebrow}>How</h3>
        <ol style={{ margin: 0, paddingLeft: 20, display: 'grid', gap: 6 }}>{m.how.map((h) => <li key={h}>{h}</li>)}</ol>
        <h3 style={eyebrow}>When to use it</h3><p style={{ margin: 0 }}>{m.when}</p>
      </section>
    </WellnessFrame>
  );
}
