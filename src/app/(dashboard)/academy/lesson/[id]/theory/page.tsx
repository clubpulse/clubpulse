import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { lessonById, trackOf } from '@/lib/academy-v1/content';
import { loadProgress } from '@/lib/academy-v1/server';
import { AcademyFrame } from '@/components/academy/v1/ui';
import { TheoryClient } from '@/components/academy/v1/TheoryClient';

export const metadata: Metadata = { title: 'Theory | Academy' };

export default async function TheoryPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const lesson = lessonById(id);
  if (!lesson?.written || !lesson.theory || !trackOf(id)) notFound();
  const done = (await loadProgress(user.id)).find((r) => r.lesson_id === id)?.theory_done ?? false;
  return (
    <AcademyFrame screen="A5" title="Theory" back={{ href: `/academy/lesson/${id}`, label: lesson.title }}>
      <TheoryClient lessonId={id} theory={lesson.theory} alreadyDone={done} />
    </AcademyFrame>
  );
}
