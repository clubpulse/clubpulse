// A8 Film step. Shows the lesson's film instruction and opens Analysis with the matching type and the lesson id, so
// the score comes back to the lesson. Players under 13 see the consent screen first (Analysis shows it too, so a
// direct link cannot skip it). A clip filmed here is analysed in Analysis; no clip yet is the default state.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { lessonById, trackOf } from '@/lib/academy-v1/content';
import { ANALYSIS_LABELS } from '@/lib/academy-v1/rules';
import { AcademyFrame, card, quietButton } from '@/components/academy/v1/ui';
import { FilmGate } from '@/components/academy/v1/FilmGate';

export const metadata: Metadata = { title: 'Film | Academy' };

export default async function FilmPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const lesson = lessonById(id);
  if (!lesson?.written || !lesson.practical || !trackOf(id)) notFound();
  const type = lesson.practical.film.analysis;
  const href = type === 'batting' || type === 'bowling' ? `/analyse?lesson=${encodeURIComponent(id)}&mode=${type}` : `/analyse?type=${type}&lesson=${encodeURIComponent(id)}`;
  return (
    <AcademyFrame screen="A8" title="Film this" back={{ href: `/academy/lesson/${id}`, label: lesson.title }}>
      <section style={{ ...card, display: 'grid', gap: 8 }} data-academy-state="no-clip">
        <strong>No clip yet.</strong>
        <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>Film your drill, then come back. {lesson.practical.film.instruction}</p>
        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>Analysis type: {ANALYSIS_LABELS[type]}. A score of 70 or more passes the lesson.</p>
      </section>
      <FilmGate href={href} lessonHref={`/academy/lesson/${id}`} />
      <Link href={`/academy/lesson/${id}/done`} style={quietButton}>See my score</Link>
    </AcademyFrame>
  );
}
