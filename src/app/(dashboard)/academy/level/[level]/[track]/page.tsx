// A3 Track: five lessons in order, each with two small marks (Theory, Practical).
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { levelByKey, levelComingSoon } from '@/lib/academy-v1/content';
import { loadProgress, summarise } from '@/lib/academy-v1/server';
import { AcademyFrame, LockNote, Mark, card } from '@/components/academy/v1/ui';

export const metadata: Metadata = { title: 'Track | Academy' };

export default async function TrackPage({ params }: { params: Promise<{ level: string; track: string }> }) {
  const user = await requireUser();
  const { level: lk, track: tk } = await params;
  const level = levelByKey(lk);
  const track = level?.tracks.find((t) => t.key === tk);
  if (!level || !track) notFound();
  if (levelComingSoon(level)) redirect(`/academy/level/${level.key}`);
  const rows = await loadProgress(user.id);
  const byId = new Map(rows.map((r) => [r.lesson_id, r]));
  const sum = summarise(rows);
  const unlocked = sum.levels.find((l) => l.key === level.key)!.unlocked;
  return (
    <AcademyFrame screen="A3" title={track.title} back={{ href: `/academy/level/${level.key}`, label: level.title }}>
      {!unlocked && <LockNote><strong>{level.title} is locked.</strong> Finish the level before it to open these lessons.</LockNote>}
      <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 10 }}>
        {track.lessons.map((l, i) => {
          const p = byId.get(l.id);
          const open = unlocked && l.written;
          const inner = (
            <>
              <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.6)' }}>Lesson {i + 1}</span>
              <strong style={{ fontSize: 17 }}>{l.title}</strong>
              {l.written && <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>{l.goal}</span>}
              {l.written
                ? <span style={{ display: 'flex', gap: 12 }}><Mark done={!!p?.theory_done} label="Theory" /><Mark done={!!p?.practical_done} label="Practical" />{p?.passed && <Mark done label="Passed" />}</span>
                : <span style={{ fontSize: 13, color: '#F0E2BE' }}>Coming soon</span>}
            </>
          );
          return (
            <li key={l.id}>
              {open
                ? <Link href={`/academy/lesson/${l.id}`} data-academy-lesson={l.id} style={{ ...card, display: 'grid', gap: 4, textDecoration: 'none', color: '#fff' }}>{inner}</Link>
                : <div data-academy-lesson={l.id} aria-disabled="true" style={{ ...card, display: 'grid', gap: 4, opacity: 0.6 }}>{inner}</div>}
            </li>
          );
        })}
      </ol>
    </AcademyFrame>
  );
}
