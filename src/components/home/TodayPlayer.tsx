import { adultFeatureAccess } from '@/lib/safeguarding/adult-features';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { createClient } from '@/lib/supabase/server';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { quoteFor } from '@/lib/home/today';
import { lastSessionVideo } from '@/lib/home/nets';
import { lessonIdForMark } from '@/lib/academy/fixit-map';
import { LESSONS } from '@/lib/academy/content';
import { loadAnalyses, loadNetsThisWeek, loadScoresThisWeek } from '@/lib/home/player-home.server';
import { analysisCountText, formatDay, type Loaded, type ScheduleItem } from '@/lib/home/player-home';
import { TECHNIQUE_ASSESSMENT_NAME, TECHNIQUE_ASSESSMENT_NOTE } from '@/lib/analysis/terminology';
import { AppIcon } from '@/components/app/AppIcon';
import { OneFixCard } from '@/components/home/OneFixCard';
import { LastSessionThumb } from '@/components/home/LastSessionThumb';
import { oneFixFor, whyBullets } from '@/lib/coach/one-fix';
import { ActionLink, EmptyState, ErrorState, MeasurementNote, Panel, SectionHeading, StatList, StatRow, StatusLabel } from '@/components/app/kit';

/** A number that may not have loaded: the value, or the word "Unavailable". A failed read is never shown as 0. */
function figure(l: Loaded<number>): ReactNode {
  return l.state === 'ok' ? l.data : l.state === 'empty' ? 0 : <StatusLabel tone="attention">Unavailable</StatusLabel>;
}

/**
 * Home > Today for a player. Order: technical focus (or first-analysis guidance), training continuation, upcoming sessions,
 * progress summary, wellness check-in where available, Coach AI. Every figure is read for this player and says when it could
 * not be read. Nothing is estimated or invented.
 */
export async function TodayPlayer({ userId, firstName, schedule, coachAi, wellnessOpen }: {
  userId: string; firstName: string; schedule: Loaded<ScheduleItem[]>; coachAi: 'open' | 'plan'; wellnessOpen: boolean;
}) {
  const [analyses, nets, scores] = await Promise.all([loadAnalyses(userId), loadNetsThisWeek(userId), loadScoresThisWeek(userId)]);
  const rows = analyses.state === 'ok' ? analyses.data.rows : [];
  const coachAiOpen = (await adultFeatureAccess(userId)).eligible;
  const latest = rows[0]?.result_json as SavedAnalysis | undefined;
  const before = latest ? rows.slice(1).map((r) => r.result_json as SavedAnalysis).find((r) => sameKind(latest, r)) ?? null : null;
  const fix = latest ? pickFix(latest, before) : null;
  const now = new Date();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now);
  const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long' }).format(now);
  const thumb = await createClient().then((db) => lastSessionVideo(db, rows)).catch(() => null);
  const lessonId = fix?.fixKey && latest ? lessonIdForMark(fix.fixKey, latest.mode as 'batting' | 'bowling') : null;
  const lesson = lessonId ? LESSONS.find((l) => l.id === lessonId) ?? null : null;
  const upcoming = schedule.state === 'ok' ? schedule.data.slice(0, 3) : [];

  return (
    <section aria-label="Today" className="bc-stack">
      <header className="bc-head">
        <div className="bc-head-top">
          <h2 className="bc-title">{firstName ? `Ready for nets, ${firstName}?` : 'Ready for nets?'}</h2>
          <span className="bc-day">{weekday}</span>
        </div>
        <p data-cricket-thought className="bc-thought">{quoteFor(today)}</p>
      </header>

      {/* 1. Technical focus, or guidance for a first analysis */}
      {analyses.state === 'error' ? (
        <Panel accent="#FBBF24" label="Technical focus">
          <ErrorState title="We could not load your latest analysis" action={<ActionLink href="/dashboard" variant="secondary">Try again</ActionLink>}>
            Your analyses are safe. This is a problem loading them just now.
          </ErrorState>
        </Panel>
      ) : fix?.fixLabel ? (() => {
        // The card shows a validated short answer, never the paragraph. Older clips with no answer get the safe default.
        const card = oneFixFor((rows[0]?.result_json as { oneFix?: unknown } | undefined)?.oneFix, fix.fixLabel);
        const delta = fix.before != null ? fix.mark - fix.before : null;
        const chips = [`Assessment ${fix.mark}`, ...(delta != null && delta !== 0 ? [delta > 0 ? `Up ${delta}` : `Down ${Math.abs(delta)}`] : [])];
        return <OneFixCard fix={card} bullets={whyBullets(card, null)} chips={chips} thumb={thumb} />;
      })() : (
        <div className="hero-strip one-fix-card">
          <div className="one-fix-body">
            <LastSessionThumb src={thumb} />
            <div className="one-fix-copy">
              <h2 className="hero-kicker">Technical focus</h2>
              <p className="hero-title">Film one clip to get your first technical focus.</p>
              <p className="bc-sub">Film from the side with your whole body in frame.</p>
            </div>
          </div>
          <span className="one-fix-ctas"><Link href="/analyse" className="app-lime-btn">Film a clip</Link></span>
        </div>
      )}

      {/* 2. Training continuation: the Academy lesson that matches the technical focus */}
      {lesson && (
        <Panel accent="#2DD4BF" label="Training">
          <SectionHeading level={3} note="Matched to your technical focus">Continue training</SectionHeading>
          <StatList><StatRow href={`/academy/lessons/${lesson.id}`} label={lesson.title} sub={`${lesson.minutes} minute lesson`} value="Open" /></StatList>
        </Panel>
      )}

      {/* 3. Upcoming sessions */}
      <Panel label="Upcoming sessions">
        <SectionHeading level={3}>Upcoming sessions</SectionHeading>
        {schedule.state === 'error' ? (
          <ErrorState title="We could not load your sessions" action={<ActionLink href="/dashboard?seg=schedule" variant="secondary">Try again</ActionLink>} />
        ) : upcoming.length === 0 ? (
          <EmptyState title="Nothing booked yet" action={<ActionLink href="/coaching" variant="secondary">Find a coach</ActionLink>}>Coaching sessions you book will appear here.</EmptyState>
        ) : (
          <StatList>
            {upcoming.map((s) => <StatRow key={s.key} href={s.href} label={s.title} sub={`${formatDay(s.date)}${s.time ? ` at ${s.time}` : ''}`} value={s.status ? <StatusLabel tone={s.status.tone}>{s.status.label}</StatusLabel> : undefined} />)}
          </StatList>
        )}
      </Panel>

      {/* 4. Progress summary */}
      <Panel label="Progress summary">
        <SectionHeading level={3} note="Last 7 days">This week at nets</SectionHeading>
        <StatList>
          <StatRow label="Nets sessions" value={figure(nets)} />
          <StatRow label="Scores earned" value={figure(scores)} href="/launch-scores" />
          <StatRow
            label="Clips analysed" href="/development"
            sub={analyses.state === 'ok' ? analysisCountText(analyses.data.total, rows.length).sub : undefined}
            value={analyses.state === 'ok' ? analyses.data.total : analyses.state === 'empty' ? 0 : <StatusLabel tone="attention">Unavailable</StatusLabel>}
          />
        </StatList>
        {fix && <MeasurementNote title={`About the ${TECHNIQUE_ASSESSMENT_NAME.toLowerCase()}`}>{TECHNIQUE_ASSESSMENT_NOTE}</MeasurementNote>}
      </Panel>

      {/* 5 and 6. Wellness and Coach AI, where they are available */}
      <div className="bc-rows today-actions">
        {wellnessOpen && (
          <Link href="/wellness" data-today-row="wellness" className="bc-row today-action">
            <span className="bc-ico" style={{ color: '#F472B6' }}><AppIcon name="chat" size={22} stroke={1.9} /></span>
            <span className="bc-row-main"><strong>Daily check-in</strong><span className="bc-sub">Four quick questions about sleep, mood, soreness and stress</span></span>
            <span className="bc-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
          </Link>
        )}
        {coachAiOpen && (
        <Link href={coachAi === 'open' ? '/companion' : '/plan'} data-today-row="coach-ai" className="bc-row today-action">
          <span className="bc-ico" style={{ color: '#C6FF1A' }}><AppIcon name="chat" size={22} stroke={1.9} /></span>
          <span className="bc-row-main">
            <strong>Coach AI</strong>
            <span className="bc-sub">{coachAi === 'open' ? 'An AI assistant for your game. Not medical advice.' : 'An AI assistant. Part of a paid plan: see My plan.'}</span>
          </span>
          <span className="bc-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
        </Link>
        )}
      </div>
    </section>
  );
}
