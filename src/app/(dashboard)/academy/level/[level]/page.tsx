// A2 Level: four track cards with progress. A locked level shows a calm lock message and the progress towards it.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { LEVELS, levelByKey, levelComingSoon } from '@/lib/academy-v1/content';
import { LEVEL_ORDER } from '@/lib/academy-v1/rules';
import { loadProgress, summarise } from '@/lib/academy-v1/server';
import { AcademyFrame, AnimatedTick, ComingSoon, LockNote, Ring, card, primaryButton } from '@/components/academy/v1/ui';

export const metadata: Metadata = { title: 'Level | Academy' };

export default async function LevelPage({ params }: { params: Promise<{ level: string }> }) {
  const user = await requireUser();
  const { level: key } = await params;
  const level = levelByKey(key);
  if (!level) notFound();
  const rows = await loadProgress(user.id);
  const sum = summarise(rows);
  const me = sum.levels.find((l) => l.key === level.key)!;
  const passed = new Set(sum.passedIds);
  const at = LEVEL_ORDER.indexOf(level.key);
  const prev = at > 0 ? sum.levels[at - 1] : null;
  const prevTitle = at > 0 ? LEVELS[at - 1].title : '';
  const nextLevel = LEVELS[at + 1];
  if (levelComingSoon(level)) {
    return <AcademyFrame screen="A2" title={level.title} back={{ href: '/academy', label: 'Academy' }}><ComingSoon level={level.title} /></AcademyFrame>;
  }
  return (
    <AcademyFrame screen="A2" title={level.title} back={{ href: '/academy', label: 'Academy' }}>
      {!me.unlocked && prev && (
        <LockNote>
          <strong>Finish {prevTitle} to unlock {level.title}.</strong><br />
          {prev.passed} of {prev.written} {prevTitle} lessons passed.
        </LockNote>
      )}
      {me.complete && (
        <section style={{ ...card, display: 'grid', gap: 8, justifyItems: 'start' }} data-academy-state="level-complete">
          <AnimatedTick />
          <strong style={{ fontSize: 18 }}>{level.title} complete</strong>
          <span style={{ fontSize: 15 }}>{me.passed} lessons passed.{nextLevel ? (levelComingSoon(nextLevel) ? ` ${nextLevel.title} is coming soon.` : ` ${nextLevel.title} is unlocked.`) : ''}</span>
          {nextLevel && !levelComingSoon(nextLevel) && <Link href={`/academy/level/${nextLevel.key}`} style={{ ...primaryButton, width: '100%' }}>Go to {nextLevel.title}</Link>}
        </section>
      )}
      <div style={{ display: 'grid', gap: 10, opacity: me.unlocked ? 1 : 0.55 }}>
        {level.tracks.map((t) => {
          const done = t.lessons.filter((l) => passed.has(l.id)).length;
          return (
            <Link key={t.id} href={`/academy/level/${level.key}/${t.key}`} data-academy-track={t.key} style={{ ...card, display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', color: '#fff' }}>
              <Ring size={52} value={t.lessons.length ? done / t.lessons.length : 0} label={`${done} of ${t.lessons.length} passed`} />
              <div style={{ display: 'grid', gap: 2 }}><strong style={{ fontSize: 17 }}>{t.title}</strong><span style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>{done} of {t.lessons.length} passed</span></div>
            </Link>
          );
        })}
      </div>
    </AcademyFrame>
  );
}
