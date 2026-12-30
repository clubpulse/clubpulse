import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';

export const metadata: Metadata = { title: 'Skill pathway' };

export default async function PathwayPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const user = await requireUser();
  const a = await getAcademy(user.id);
  const pathway = a.pathways.find((p) => p.key === key);
  if (!pathway) notFound();
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '8px 0 24px', fontFamily: "'Inter', sans-serif", color: '#101211' }}>
      <p style={{ margin: '0 0 12px' }}><Link href="/academy/pathways" style={{ color: '#10251E', fontWeight: 700 }}>Skill pathways</Link></p>
      <header style={{ display: 'grid', gap: 8, paddingBottom: 16, borderBottom: '3px solid #0B5E57' }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#0B5E57' }}>Academy</p>
        <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', textTransform: 'uppercase' }}>{pathway.title}</h1>
        <p style={{ margin: 0, color: '#3d4440' }}>{pathway.blurb}</p>
      </header>
      {pathway.secure && <p>Every step is secure. This pathway certificate is yours.</p>}
      <ol style={{ padding: 0, listStyle: 'none', margin: '8px 0 0' }}>
        {pathway.steps.map((step, i) => (
          <li key={step.tier} style={{ padding: '16px 0', borderBottom: '1px solid rgba(16,18,17,0.12)' }}>
            <p style={{ margin: 0 }}><strong>{i + 1}. {step.tierLabel}</strong> · {step.status === 'open' ? 'Not marked' : step.status === 'learning' ? 'Learning' : 'Secure'}</p>
            <p style={{ margin: '6px 0' }}><Link href={`/academy/lessons/${step.lessonId}`} style={{ color: '#10251E', fontWeight: 700 }}>{step.lessonTitle}</Link></p>
            <p style={{ margin: 0, color: '#3d4440' }}>{step.drill}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
