import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Skill pathway' };

export default async function PathwayPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const user = await requireUser();
  const a = await getAcademy(user.id);
  const pathway = a.pathways.find((p) => p.key === key);
  if (!pathway) notFound();
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <p><Link href="/academy/pathways">← Skill pathways</Link></p>
      <h1>{pathway.title}</h1>
      <p>{pathway.blurb}</p>
      {pathway.secure && <p>Every step is secure. This pathway certificate is yours.</p>}
      <ol style={{ padding: 0, listStyle: 'none' }}>
        {pathway.steps.map((step, i) => (
          <li key={step.tier} style={{ padding: '14px 0', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <p style={{ margin: 0 }}><strong>{i + 1}. {step.tierLabel}</strong> · {step.status === 'open' ? 'Not marked' : step.status === 'learning' ? 'Learning' : 'Secure'}</p>
            <p style={{ margin: '6px 0' }}><Link href={`/academy/lessons/${step.lessonId}`}>{step.lessonTitle}</Link></p>
            <p style={{ margin: 0 }}>{step.drill}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
