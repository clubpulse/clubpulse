import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { requireUser } from '@/lib/auth/server';
import { getAcademy, getAcademyLesson } from '@/lib/academy/service';
import { LessonPlayer } from '@/components/academy/LessonPlayer';
import { DrillClip } from '@/components/academy/DrillClip';

export const metadata: Metadata = { title: 'Academy lesson' };

const card: CSSProperties = { background: '#121A36', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 18, padding: 22 };
const eyebrow: CSSProperties = { margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#2DD4BF' };
const pill: CSSProperties = { display: 'inline-flex', alignItems: 'center', minHeight: 28, padding: '0 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 };

/** "Grip: hold it softly" gives a lead-in and the rest; a point with no colon has no lead-in. */
function splitPoint(p: string): { lead: string | null; rest: string } {
  const at = p.indexOf(':');
  if (at > 0 && at <= 40) return { lead: p.slice(0, at).trim(), rest: p.slice(at + 1).trim() };
  return { lead: null, rest: p };
}

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  // getAcademyLesson returns the questions without the answers
  const [lesson, academy] = await Promise.all([getAcademyLesson(user.id, id), getAcademy(user.id)]);
  if (!lesson) notFound();
  const practise = `/academy/plan?focus=${encodeURIComponent(lesson.title.slice(0, 200))}`;
  return (
    <article data-academy-lesson style={{ maxWidth: 680, margin: '0 auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <Link href={`/academy/tracks/${lesson.track}`} style={{ color: '#2DD4BF', fontWeight: 700, fontSize: 14, textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>← {lesson.trackTitle}</Link>

      <header style={{ display: 'grid', gap: 12 }}>
        <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(28px, 6vw, 36px)', lineHeight: 1.1, letterSpacing: '-0.02em' }}>{lesson.title}</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ ...pill, background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.85)' }}>{lesson.minutes} min</span>
          {lesson.passed && <span style={{ ...pill, background: '#C6FF1A', color: '#0A1024' }}>Passed</span>}
        </div>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6, color: 'rgba(255,255,255,0.86)' }}>{lesson.intro}</p>
      </header>

      <section style={{ ...card, display: 'grid', gap: 6 }} aria-label="Key points">
        <p style={eyebrow}>Key points</p>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {lesson.points.map((p, i) => {
            const { lead, rest } = splitPoint(p);
            return (
              <li key={i} style={{ display: 'flex', gap: 12, padding: '14px 0', borderTop: i === 0 ? 0 : '1px solid rgba(255,255,255,0.08)' }}>
                <span aria-hidden style={{ flexShrink: 0, width: 8, height: 8, borderRadius: 999, background: '#2DD4BF', marginTop: 9 }} />
                <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6, color: 'rgba(255,255,255,0.86)' }}>
                  {lead && <strong style={{ display: 'block', color: '#fff', fontWeight: 700 }}>{lead}</strong>}
                  {rest}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section style={{ ...card, display: 'grid', gap: 10 }} aria-label="Try it">
        <p style={eyebrow}>Try it</p>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6, color: 'rgba(255,255,255,0.86)' }}>{lesson.tryIt}</p>
        <DrillClip clip={lesson.clip} />
        <Link href={practise} style={{ color: '#2DD4BF', fontWeight: 700, fontSize: 15, textDecoration: 'none', minHeight: 44, display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start' }}>Practise in Net Plan</Link>
      </section>

      {lesson.feedback && (
        <aside style={{ ...card, borderColor: 'rgba(198,255,26,0.35)', display: 'grid', gap: 8 }}>
          <p style={{ ...eyebrow, color: '#C6FF1A' }}>From your coach</p>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.6 }}>{lesson.feedback.note}</p>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: 'rgba(255,255,255,0.8)' }}><strong style={{ color: '#fff' }}>Focus.</strong> {lesson.feedback.focus}</p>
        </aside>
      )}

      <LessonPlayer id={lesson.id} questions={lesson.questions} passed={lesson.passed} trackKey={lesson.track} scores={academy.scores.lesson} />
    </article>
  );
}
