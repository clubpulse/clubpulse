// A4 Lesson overview: goal, why it matters, and the two parts. Theory first, then Practical.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { lessonById, trackOf } from '@/lib/academy-v1/content';
import { loadProgress, summarise } from '@/lib/academy-v1/server';
import { AcademyFrame, LockNote, Mark, card, eyebrow, primaryButton, quietButton } from '@/components/academy/v1/ui';

export const metadata: Metadata = { title: 'Lesson | Academy' };

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const lesson = lessonById(id);
  const at = trackOf(id);
  if (!lesson || !at || !lesson.written) notFound();
  const rows = await loadProgress(user.id);
  const p = rows.find((r) => r.lesson_id === id);
  const unlocked = summarise(rows).levels.find((l) => l.key === at.level.key)!.unlocked;
  const theoryDone = !!p?.theory_done, practicalDone = !!p?.practical_done;
  const belowPass = p?.score != null && !p.passed && theoryDone && practicalDone;
  return (
    <AcademyFrame screen="A4" title={lesson.title} back={{ href: `/academy/level/${at.level.key}/${at.track.key}`, label: at.track.title }}>
      {!unlocked && <LockNote><strong>{at.level.title} is locked.</strong> Finish the level before it to open this lesson.</LockNote>}
      <section style={{ ...card, display: 'grid', gap: 8 }}>
        <p style={eyebrow}>Goal</p><p style={{ margin: 0, fontSize: 17, lineHeight: 1.5 }}>{lesson.goal}</p>
        <p style={eyebrow}>Why it matters</p><p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>{lesson.why}</p>
      </section>
      {belowPass && (
        <aside className="app-card app-cream" data-academy-state="below-pass" style={{ borderRadius: 16, padding: 16, background: '#F0E2BE', color: '#0A1024', fontSize: 15, lineHeight: 1.5 }}>
          <strong>Not yet.</strong> Your best score is {p!.score} out of 100. You need 70. Try the drill again and film a new clip. Theory and Practical stay done. Retries are unlimited.
        </aside>
      )}
      {p?.passed && <p role="status" style={{ margin: 0, color: '#C6FF1A' }}>Passed with {p.score} out of 100.</p>}
      <div style={{ display: 'grid', gap: 10 }}>
        <Link href={`/academy/lesson/${id}/theory`} aria-disabled={!unlocked} data-lesson-part="theory" style={{ ...card, textDecoration: 'none', color: '#fff', display: 'grid', gap: 4, pointerEvents: unlocked ? 'auto' : 'none' }}>
          <strong style={{ fontSize: 18 }}>Theory</strong><span style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>About 4 minutes</span><Mark done={theoryDone} label={theoryDone ? 'Done' : 'Not started'} />
        </Link>
        <Link href={`/academy/lesson/${id}/practical`} aria-disabled={!unlocked} data-lesson-part="practical" style={{ ...card, textDecoration: 'none', color: '#fff', display: 'grid', gap: 4, pointerEvents: unlocked ? 'auto' : 'none' }}>
          <strong style={{ fontSize: 18 }}>Practical</strong><span style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>About 15 minutes, then film it</span><Mark done={practicalDone} label={practicalDone ? 'Done' : 'Not started'} />
        </Link>
      </div>
      {unlocked && (!theoryDone
        ? <Link href={`/academy/lesson/${id}/theory`} style={primaryButton} data-lesson-action="theory">Start theory</Link>
        : !practicalDone
          ? <Link href={`/academy/lesson/${id}/practical`} style={primaryButton} data-lesson-action="practical">Start practical</Link>
          : <Link href={`/academy/lesson/${id}/film`} style={primaryButton} data-lesson-action="film">{p?.passed ? 'Film again' : 'Film this in Analysis'}</Link>)}
      <Link href="/academy" style={quietButton}>Academy home</Link>
    </AcademyFrame>
  );
}
