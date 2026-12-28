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
import { Ring, card, eyebrow, primaryButton } from '@/components/academy/v1/ui';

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
    <section data-academy-screen="A1" className="p7-academy" style={{ display: 'grid', gap: 18 }} aria-label="Academy levels">
      <div className="p7-hero">
        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,0.8)' }}>Your group: <strong>{band ? BAND_LABELS[band] : ''}</strong>. You can change your age in Profile.</p>
        {next && (
          <Link href={`/academy/lesson/${next.id}`} style={primaryButton} data-academy-continue={next.id}>
            {started ? 'Continue' : 'Start'} {nextLabel}
          </Link>
        )}
      </div>
      <Link href={`/academy/iq/${iqToday.id}`} data-academy-iq-today={iqToday.id} className="p7-iq" style={{ ...card, display: 'grid', gap: 6, textDecoration: 'none', color: '#fff', borderLeftColor: iqDone ? 'rgba(255,255,255,0.2)' : '#2DD4BF' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
          <span className="p7-iq-kicker" style={{ ...eyebrow, color: '#2DD4BF' }}>Today&apos;s Cricket IQ</span>
          <PillarBadge pillar={iqToday.pillar} />
        </span>
        <strong style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 24, fontWeight: 800, lineHeight: 1.1 }}>{iqToday.title}</strong>
        <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.78)' }}>{iqToday.rule}</span>
        <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>{iqDone ? 'Done today. Open it again any time.' : `${readLabel(iqToday)} read`}</span>
      </Link>
      <div className="p7-levels">
      {levels.map((lv, i) => {
        const level = LEVELS.find((l) => l.key === lv.key)!;
        // The next level lights up once it opens and nothing in it has been passed yet
        const highlight = i > 0 && lv.unlocked && lv.passed === 0 && lv.written > 0;
        return (
          <Link key={lv.key} href={`/academy/level/${lv.key}`} data-academy-level={lv.key} data-level-unlocked={lv.unlocked ? 'true' : 'false'}
            style={{ ...card, display: 'flex', alignItems: 'center', gap: 14, textDecoration: 'none', color: '#fff', borderLeftColor: highlight ? '#C6FF1A' : 'rgba(255,255,255,0.2)' }}>
            <Ring value={lv.total ? lv.passed / lv.total : 0} size={72} centre={`${lv.passed}`} sub={`of ${lv.total}`} label={`${lv.passed} of ${lv.total} lessons passed`} />
            <div style={{ flex: 1, display: 'grid', gap: 2 }}>
              <strong style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 24, fontWeight: 800, lineHeight: 1.1 }}>{level.title}</strong>
              <span style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)' }}>
                {lv.unlocked ? (lv.written ? `${lv.passed} of ${lv.total} lessons passed` : 'Lessons coming soon') : (lv.key === 'club' ? 'Finish Foundation to unlock' : 'Finish Club to unlock')}
              </span>
              {lv.total > 0 && <span className="p7-seg" aria-hidden>{Array.from({ length: lv.total }, (_, n) => <i key={n} className={n < lv.passed ? 'on' : undefined} />)}</span>}
            </div>
            {!lv.unlocked && <Glyph e="lock" size={22} motion="none" />}
          </Link>
        );
      })}
      </div>
      {!started && <p style={{ ...eyebrow, color: 'rgba(255,255,255,0.6)' }}>Foundation is open. Club and Performance open as you go.</p>}
    </section>
  );
}
