// A9 Lesson complete: a quiet animated tick, the score out of 100, the next lesson and the Fix card. Below 70 it is
// "Not yet" with the top fault and the same drill, and the lesson stays open. Last lesson of a level: level complete.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { lessonById, nextLesson, trackOf, levelByKey, levelComingSoon } from '@/lib/academy-v1/content';
import { PASS_MARK, levelComplete } from '@/lib/academy-v1/rules';
import { loadProgress, summarise } from '@/lib/academy-v1/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { AcademyFrame, AnimatedTick, card, primaryButton, quietButton } from '@/components/academy/v1/ui';

export const metadata: Metadata = { title: 'Lesson result | Academy' };

export default async function DonePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const lesson = lessonById(id);
  const at = trackOf(id);
  if (!lesson?.written || !at) notFound();
  const rows = await loadProgress(user.id);
  const p = rows.find((r) => r.lesson_id === id);
  const sum = summarise(rows);
  const lv = sum.levels.find((l) => l.key === at.level.key)!;
  const next = nextLesson(id);
  const levelsAfter = levelByKey(at.level.key) && sum.levels[sum.levels.findIndex((l) => l.key === at.level.key) + 1];
  const justFinished = !!p?.passed && levelComplete({ key: lv.key, lessonIds: at.level.tracks.flatMap((t) => t.lessons.filter((x) => x.written).map((x) => x.id)) }, new Set(sum.passedIds));
  let topFault: string | null = null;
  if (p && p.score != null && !p.passed) {
    const { data } = await createAdminClient().from('analysis_results').select('coaching_paragraph').eq('user_id', user.id).eq('lesson_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle();
    topFault = data?.coaching_paragraph ?? null;
  }
  const back = { href: `/academy/lesson/${id}`, label: lesson.title };
  if (!p || p.score == null) {
    return (
      <AcademyFrame screen="A9" title="Waiting for your clip" back={back}>
        <section style={{ ...card, display: 'grid', gap: 8 }} data-academy-state="processing">
          <strong>Reading your clip</strong>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>You can leave. The lesson updates when it is ready. No clip yet? Film your drill, then come back.</p>
        </section>
        <Link href={`/academy/lesson/${id}/film`} style={primaryButton}>Film this in Analysis</Link>
      </AcademyFrame>
    );
  }
  if (!p.passed) {
    return (
      <AcademyFrame screen="A9" title="Not yet" back={back}>
        <section style={{ ...card, display: 'grid', gap: 8 }} data-academy-state="below-pass">
          <div style={{ fontSize: 40, fontWeight: 800 }}>{p.score}<span style={{ fontSize: 18, opacity: 0.7 }}> / 100</span></div>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>You need {PASS_MARK}. {topFault ? <>Your top fix: {topFault}</> : 'Try the drill again.'}</p>
          {!(p.theory_done && p.practical_done) && <p style={{ margin: 0, fontSize: 14, color: '#F0E2BE' }}>Finish both Theory and Practical too. A lesson passes when both are done and the score is {PASS_MARK} or more.</p>}
          <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>Both parts stay done. Only a new clip is needed. Retries are unlimited.</p>
        </section>
        <Link href={`/academy/lesson/${id}/practical`} style={primaryButton}>Do the drill again</Link>
        <Link href={`/academy/lesson/${id}/film`} style={quietButton}>Film a new clip</Link>
      </AcademyFrame>
    );
  }
  return (
    <AcademyFrame screen="A9" title={justFinished ? `${at.level.title} complete` : 'Lesson passed'} back={back}>
      <section style={{ ...card, display: 'grid', gap: 10, justifyItems: 'start' }} data-academy-state={justFinished ? 'level-complete' : 'passed'}>
        <AnimatedTick />
        <div style={{ fontSize: 40, fontWeight: 800 }}>{p.score}<span style={{ fontSize: 18, opacity: 0.7 }}> / 100</span></div>
        {justFinished && <p style={{ margin: 0, fontSize: 16 }}>{lv.passed} lessons passed.{levelsAfter ? (levelComingSoon(levelByKey(levelsAfter.key)!) ? ` ${levelByKey(levelsAfter.key)!.title} is coming soon.` : ` ${levelByKey(levelsAfter.key)!.title} is unlocked.`) : ''}</p>}
      </section>
      {justFinished && levelsAfter && !levelComingSoon(levelByKey(levelsAfter.key)!)
        ? <Link href={`/academy/level/${levelsAfter.key}`} style={primaryButton}>Go to {levelByKey(levelsAfter.key)!.title}</Link>
        : next?.written ? <Link href={`/academy/lesson/${next.id}`} style={primaryButton} data-academy-next={next.id}>Next lesson: {next.title}</Link> : <Link href="/academy" style={primaryButton}>Academy home</Link>}
      <Link href="/home" style={quietButton}>See my Fix card</Link>
    </AcademyFrame>
  );
}
