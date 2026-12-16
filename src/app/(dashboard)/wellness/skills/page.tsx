import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { W } from '@/lib/wellness/v1';
import { WellnessFrame, card } from '@/components/wellness/v1/WellnessFrame';

export const metadata: Metadata = { title: 'Mental Skills | Wellness' };

export default async function SkillsPage() {
  await requireUser();
  return (
    <WellnessFrame current="skills">
      <div style={{ display: 'grid', gap: 10 }}>
        {W.mental.map((m, i) => (
          <Link key={m.id} href={`/wellness/skills/${i + 1}`} data-wellness-row={m.id} style={{ ...card, textDecoration: 'none', color: '#fff', display: 'grid', gap: 4 }}>
            <strong style={{ fontSize: 17 }}>{m.title}</strong>
            <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.78)' }}>{m.what}</span>
          </Link>
        ))}
      </div>
    </WellnessFrame>
  );
}
