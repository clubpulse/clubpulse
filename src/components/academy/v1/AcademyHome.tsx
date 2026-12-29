// A0 (age) or A1 (Academy home): three level cards with progress rings and one Continue button.
import Link from 'next/link';
import { Glyph } from '@/components/icons/Glyph';
import { AgeStep } from '@/components/wellness/v1/AgeStep';
import { LEVELS, allLessons, trackOf } from '@/lib/academy-v1/content';
import { BAND_LABELS } from '@/lib/academy-v1/rules';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { loadProgress, summarise } from '@/lib/academy-v1/server';
import { featuredBite, readLabel } from '@/lib/academy/cricket-iq';
import { loadIqCompleted } from '@/lib/academy/iq-service';
import { ukToday } from '@/lib/utils/uk-date';
import { PillarBadge } from '@/components/academy/iq/ui';
import { EditorialPhoto } from '@/components/v8/EditorialPhoto';
import '@/components/v8/v8.css';

export async function AcademyHome({ userId }: { userId: string }) {
  const [age, rows, iqCompleted] = await Promise.all([getAgeInfo(userId), loadProgress(userId), loadIqCompleted(userId)]);
  if (age.age == null) return <div data-academy-screen="A0"><AgeStep /></div>;
  const { levels, passedIds } = summarise(rows);
  const passed = new Set(passedIds);
  const next = allLessons().find((l) => l.written && !passed.has(l.id));
  const started = rows.length > 0;
  const iqToday = featuredBite(ukToday());
  const iqDone = iqCompleted.includes(iqToday.id);
  const nextAt = next ? trackOf(next.id) : null;
  const nextLabel = next && nextAt ? `${nextAt.level.title} ${nextAt.track.title} ${nextAt.index + 1}` : null;
  return <AcademyHomeView band={age.band} levels={levels} next={next ? { id: next.id } : null} nextLabel={nextLabel} started={started} iqToday={iqToday} iqDone={iqDone} />;
}

type HomeLevel = { key: string; unlocked: boolean; passed: number; written: number; total: number };

/** The Academy home as pure presentation: the same markup the page renders, so the development preview can show it with synthetic values. */
export function AcademyHomeView({ band, levels, next, nextLabel, started, iqToday, iqDone }: {
  band: keyof typeof BAND_LABELS | null; levels: HomeLevel[]; next: { id: string } | null; nextLabel: string | null; started: boolean;
  iqToday: ReturnType<typeof featuredBite>; iqDone: boolean;
}) {
  return (
    <section data-academy-screen="A1" className="v8-acad" aria-label="Academy levels">
      <div className="v8-acad-lead">
        <div className="v8-acad-lead-copy">
          <p className="v8-eyebrow" data-tone="teal">Academy</p>
          <h2 className="v8-h1">Learn the game properly.</h2>
          <p className="v8-lede">Your group: <strong>{band ? BAND_LABELS[band] : ''}</strong>. You can change your age in Profile.</p>
        </div>
        {next && (
          <Link href={`/academy/lesson/${next.id}`} className="v8-btn" data-variant="primary" data-academy-continue={next.id}>
            {started ? 'Continue' : 'Start'} {nextLabel}
          </Link>
        )}
      </div>

      <EditorialPhoto slot="academy" kicker="Academy" />

      <Link href={`/academy/iq/${iqToday.id}`} data-academy-iq-today={iqToday.id} className="v8-iq">
        <span className="v8-iq-head">
          <span className="v8-eyebrow v8-iq-kicker">Today&apos;s Cricket IQ</span>
          <PillarBadge pillar={iqToday.pillar} />
        </span>
        <strong className="v8-iq-title">{iqToday.title}</strong>
        <span className="v8-iq-rule">{iqToday.rule}</span>
        <span className="v8-iq-meta">{iqDone ? 'Done today. Open it again any time.' : `${readLabel(iqToday)} read`}</span>
      </Link>

      <div>
        <div className="v8-section-head"><h3 className="v8-eyebrow">Levels</h3></div>
        <ol className="v8-levels">
          {levels.map((lv, i) => {
            const level = LEVELS.find((l) => l.key === lv.key)!;
            const highlight = i > 0 && lv.unlocked && lv.passed === 0 && lv.written > 0;
            const state = !lv.unlocked ? 'locked' : lv.passed > 0 && lv.passed === lv.total ? 'complete' : highlight ? 'next' : 'open';
            return (
              <li key={lv.key}>
                <Link href={`/academy/level/${lv.key}`} data-academy-level={lv.key} data-level-unlocked={lv.unlocked ? 'true' : 'false'} data-state={state} className="v8-level">
                  <span className="v8-num v8-level-n" aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                  <span className="v8-level-body">
                    <strong className="v8-level-title">{level.title}</strong>
                    <span className="v8-level-sub">
                      {lv.unlocked ? (lv.written ? `${lv.passed} of ${lv.total} lessons passed` : 'Lessons coming soon') : (lv.key === 'club' ? 'Finish Foundation to unlock' : 'Finish Club to unlock')}
                    </span>
                    {lv.total > 0 && <span className="v8-seg" role="img" aria-label={`${lv.passed} of ${lv.total} lessons passed`}>{Array.from({ length: lv.total }, (_, n) => <i key={n} className={n < lv.passed ? 'on' : undefined} />)}</span>}
                  </span>
                  <span className="v8-level-state">
                    {!lv.unlocked ? (<><Glyph e="lock" size={18} motion="none" /><span>Locked</span></>) : <span>{state === 'complete' ? 'Complete' : state === 'next' ? 'Next level' : lv.passed > 0 ? 'In progress' : 'Open'}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
      {!started && <p className="v8-drill">Foundation is open. Club and Performance open as you go.</p>}
    </section>
  );
}
