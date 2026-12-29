import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';
import { AcademyBackLink } from '@/components/academy/AcademyBackLink';

export const metadata: Metadata = { title: 'Skill pathways' };

export default async function PathwaysPage() {
  const user = await requireUser();
  const a = await getAcademy(user.id);
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '8px 0 24px', fontFamily: "'Inter', sans-serif", color: '#101211' }}>
      <AcademyBackLink />
      <header style={{ display: 'grid', gap: 8, paddingBottom: 16, borderBottom: '3px solid #0B5E57' }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#0B5E57' }}>Academy</p>
        <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', textTransform: 'uppercase' }}>Skill pathways</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: '#3d4440' }}>Four pathways. Three steps each: Beginner, Club, Advanced. A coach marks a step as learning or secure.</p>
      </header>
      <ul style={{ listStyle: 'none', padding: 0, margin: '8px 0 0' }}>
        {a.pathways.map((p) => (
          <li key={p.key} style={{ padding: '16px 0', borderBottom: '1px solid rgba(16,18,17,0.12)' }}>
            <Link href={`/academy/pathways/${p.key}`} style={{ color: '#101211', textDecoration: 'none' }}><strong style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 22 }}>{p.title}</strong></Link>
            <div style={{ marginTop: 4, color: '#3d4440' }}>{p.blurb} · {p.secure ? 'Complete' : p.currentLabel}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
