import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';
import { Glyph } from '@/components/icons/Glyph';
import { AcademyBackLink } from '@/components/academy/AcademyBackLink';

export const metadata: Metadata = { title: 'Academy progress' };

const card = { background: '#ffffff', border: '1px solid rgba(16,18,17,0.18)', borderRadius: 0, padding: 18 } as const;
const h2 = { margin: '0 0 8px', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, letterSpacing: '-0.02em', textTransform: 'uppercase' as const, color: '#101211' };

export default async function ProgressPage() {
  const user = await requireUser();
  const a = await getAcademy(user.id);
  const certificates = [
    ...a.tracks.filter((t) => t.total > 0 && t.done === t.total).map((t) => ({ label: t.title, href: `/academy/certificate/${t.key}` })),
    ...(a.tracks.every((t) => t.total > 0 && t.done === t.total) ? [{ label: 'Academy Graduate', href: '/academy/certificate/graduate' }] : []),
    ...a.pathways.filter((p) => p.secure).map((p) => ({ label: `${p.title} pathway`, href: `/academy/pathways/${p.key}` })),
  ];
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '8px 0 24px', display: 'flex', flexDirection: 'column', gap: 16, fontFamily: "'Inter', sans-serif", color: '#101211' }}>
      <AcademyBackLink />
      <header style={{ display: 'grid', gap: 8, paddingBottom: 16, borderBottom: '3px solid #0B5E57' }}>
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#0B5E57' }}>Academy</p>
        <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', textTransform: 'uppercase' }}>Your progress</h1>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: '#3d4440' }}>{a.level.title} · {a.level.passed} of {a.level.total} lessons passed</p>
      </header>

      <section style={card}>
        <h2 style={h2}>Lessons</h2>
        {a.tracks.map((t) => (
          <p key={t.key} style={{ margin: '10px 0 0', display: 'flex', justifyContent: 'space-between', gap: 12, paddingTop: 10, borderTop: '1px solid rgba(16,18,17,0.12)' }}>
            <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Glyph e={t.icon} size={16} colour="#10251E" />{t.title}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{t.done}/{t.total}</span>
          </p>
        ))}
      </section>

      <section style={card}>
        <h2 style={h2}>Technique</h2>
        {a.fix ? (
          <>
            <p style={{ margin: 0 }}>Lowest mark: {a.fix.label} ({a.fix.score})</p>
            {a.trend && <p style={{ margin: '8px 0 0', color: '#3d4440' }}>{a.trend}</p>}
            <p style={{ margin: '8px 0 0' }}><Link href={`/academy/lessons/${a.fix.lessonId}`} style={{ color: '#10251E', fontWeight: 700 }}>{a.fix.lessonTitle}</Link></p>
          </>
        ) : <p style={{ margin: 0, color: '#3d4440' }}>Film a clip in Analyse and your lowest mark will show here.</p>}
        {a.feedback[0] && (
          <p style={{ margin: '12px 0 0' }}><strong>Coach note.</strong> {a.feedback[0].note} <span style={{ color: '#3d4440' }}>Focus: {a.feedback[0].focus}</span></p>
        )}
      </section>

      <section style={card}>
        <h2 style={h2}>This week</h2>
        {a.plan ? <p style={{ margin: 0 }}>{a.plan.focus}. <Link href="/academy/plan" style={{ color: '#10251E', fontWeight: 700 }}>Open the plan</Link></p> : <p style={{ margin: 0 }}><Link href="/academy/plan" style={{ color: '#10251E', fontWeight: 700 }}>Make a practice plan</Link></p>}
        {a.assignments[0] && <p style={{ margin: '8px 0 0' }}>From your coach: {a.assignments[0].title}</p>}
      </section>

      <section style={card}>
        <h2 style={h2}>Skill pathways</h2>
        {a.pathways.map((p) => (
          <p key={p.key} style={{ margin: '10px 0 0', display: 'flex', justifyContent: 'space-between', gap: 12, paddingTop: 10, borderTop: '1px solid rgba(16,18,17,0.12)' }}>
            <Link href={`/academy/pathways/${p.key}`} style={{ color: '#10251E', fontWeight: 700 }}>{p.title}</Link>
            <span style={{ color: '#3d4440' }}>{p.secure ? 'Complete' : p.currentLabel}</span>
          </p>
        ))}
      </section>

      <section style={card}>
        <h2 style={h2}>Certificates</h2>
        {certificates.length === 0 && <p style={{ margin: 0, color: '#3d4440' }}>Certificates appear here when you finish a track or a coach marks a pathway secure.</p>}
        {certificates.map((c) => <p key={c.href} style={{ margin: '8px 0 0' }}><Link href={c.href} style={{ color: '#10251E', fontWeight: 700 }}>{c.label}</Link></p>)}
      </section>
    </div>
  );
}
