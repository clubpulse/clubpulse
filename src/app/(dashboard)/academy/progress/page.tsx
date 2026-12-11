import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getAcademy } from '@/lib/academy/service';
import { Glyph } from '@/components/icons/Glyph';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Academy progress' };

const card = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: 18 } as const;

export default async function ProgressPage() {
  const user = await requireUser();
  const a = await getAcademy(user.id);
  const certificates = [
    ...a.tracks.filter((t) => t.total > 0 && t.done === t.total).map((t) => ({ label: t.title, href: `/academy/certificate/${t.key}` })),
    ...(a.tracks.every((t) => t.total > 0 && t.done === t.total) ? [{ label: 'Academy Graduate', href: '/academy/certificate/graduate' }] : []),
    ...a.pathways.filter((p) => p.secure).map((p) => ({ label: `${p.title} pathway`, href: `/academy/pathways/${p.key}` })),
  ];
  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14, fontFamily: "'Inter', sans-serif" }}>
      <p style={{ margin: 0 }}><Link href="/academy">← Academy</Link></p>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", margin: 0 }}>Your progress</h1>

      <section style={card}>
        <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>Lessons</h2>
        <p style={{ margin: 0 }}>{a.level.title} · {a.level.passed} of {a.level.total} passed</p>
        {a.tracks.map((t) => (
          <p key={t.key} style={{ margin: '8px 0 0', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ display: 'inline-flex', gap: 8, alignItems: 'center' }}><Glyph e={t.icon} size={16} />{t.title}</span>
            <span>{t.done}/{t.total}</span>
          </p>
        ))}
      </section>

      <section style={card}>
        <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>Technique</h2>
        {a.fix ? (
          <>
            <p style={{ margin: 0 }}>Lowest mark: {a.fix.label} ({a.fix.score})</p>
            {a.trend && <p style={{ margin: '8px 0 0' }}>{a.trend}</p>}
            <p style={{ margin: '8px 0 0' }}><Link href={`/academy/lessons/${a.fix.lessonId}`}>{a.fix.lessonTitle}</Link></p>
          </>
        ) : <p style={{ margin: 0 }}>Film a clip in Analyse and your lowest mark will show here.</p>}
        {a.feedback[0] && (
          <p style={{ margin: '12px 0 0' }}><strong>Coach note.</strong> {a.feedback[0].note} <span style={{ color: 'rgba(255,255,255,0.7)' }}>Focus: {a.feedback[0].focus}</span></p>
        )}
      </section>

      <section style={card}>
        <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>This week</h2>
        {a.plan ? <p style={{ margin: 0 }}>{a.plan.focus}. <Link href="/academy/plan">Open the plan</Link></p> : <p style={{ margin: 0 }}><Link href="/academy/plan">Make a practice plan</Link></p>}
        {a.assignments[0] && <p style={{ margin: '8px 0 0' }}>From your coach: {a.assignments[0].title}</p>}
      </section>

      <section style={card}>
        <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>Skill pathways</h2>
        {a.pathways.map((p) => (
          <p key={p.key} style={{ margin: '8px 0 0', display: 'flex', justifyContent: 'space-between' }}>
            <Link href={`/academy/pathways/${p.key}`}>{p.title}</Link>
            <span>{p.secure ? 'Complete' : p.currentLabel}</span>
          </p>
        ))}
      </section>

      <section style={card}>
        <h2 style={{ margin: '0 0 6px', fontSize: 16 }}>Certificates</h2>
        {certificates.length === 0 && <p style={{ margin: 0 }}>Certificates appear here when you finish a track or a coach marks a pathway secure.</p>}
        {certificates.map((c) => <p key={c.href} style={{ margin: '8px 0 0' }}><Link href={c.href}>{c.label}</Link></p>)}
      </section>
    </div>
  );
}
