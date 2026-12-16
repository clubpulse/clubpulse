import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { lessonById, trackOf } from '@/lib/academy-v1/content';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { loadProgress } from '@/lib/academy-v1/server';
import { AcademyFrame } from '@/components/academy/v1/ui';
import { PracticalClient } from '@/components/academy/v1/PracticalClient';

export const metadata: Metadata = { title: 'Practical | Academy' };

export default async function PracticalPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const lesson = lessonById(id);
  if (!lesson?.written || !lesson.practical || !trackOf(id)) notFound();
  const [rows, age] = await Promise.all([loadProgress(user.id), getAgeInfo(user.id)]);
  const done = rows.find((r) => r.lesson_id === id)?.practical_done ?? false;
  return (
    <AcademyFrame screen="A7" title="Practical" back={{ href: `/academy/lesson/${id}`, label: lesson.title }}>
      <PracticalClient lessonId={id} practical={lesson.practical} band={age.band} alreadyDone={done} />
    </AcademyFrame>
  );
}
