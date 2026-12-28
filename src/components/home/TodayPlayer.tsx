import { adultFeatureAccess } from '@/lib/safeguarding/adult-features';
import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { daysAgoIso } from '@/lib/utils/dates';
import { quoteFor } from '@/lib/home/today';
import { lastSessionVideo, netsSessionsThisWeek } from '@/lib/home/nets';
import { AppIcon } from '@/components/app/AppIcon';
import { OneFixCard } from '@/components/home/OneFixCard';
import { LastSessionThumb } from '@/components/home/LastSessionThumb';
import { oneFixFor, whyBullets } from '@/lib/coach/one-fix';

type Row = { created_at: string; coaching_paragraph: string | null; result_json: Partial<SavedAnalysis> | null };


/**
 * Home > Today for a player: greeting and one quiet cricket thought, the lime One Fix, this week at nets, then Ask Coach AI and
 * Next up. Reads fail open, so a missing table only makes a number smaller.
 */
export async function TodayPlayer({ userId, firstName, scoresThisWeek, nextUp }: { userId: string; firstName: string; scoresThisWeek: number; nextUp: { title: string; detail: string; href: string } | null }) {
  // Coach AI is not for under-18 accounts or an unknown age; the page refuses them, so the row is not offered either
  const coachAiOpen = (await adultFeatureAccess(userId)).eligible;
  const admin = createAdminClient();
  const weekAgo = daysAgoIso(7);
  const { data } = await admin.from('analysis_results').select('created_at, coaching_paragraph, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30);
  const rows = ((data ?? []) as Row[]).filter((r) => r.result_json && typeof r.result_json.mode === 'string' && typeof r.result_json.overall === 'number' && Array.isArray(r.result_json.metrics));
  const latest = rows[0]?.result_json as SavedAnalysis | undefined;
  const before = latest ? rows.slice(1).map((r) => r.result_json as SavedAnalysis).find((r) => sameKind(latest, r)) ?? null : null;
  const fix = latest ? pickFix(latest, before) : null;
  const now = new Date();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(now);
  const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'long' }).format(now);

  // Read as the signed-in player so row and storage policies apply
  const [sessions, thumb] = await Promise.all([
    netsSessionsThisWeek(admin, userId, weekAgo).catch(() => 0),
    createClient().then((db) => lastSessionVideo(db, rows)).catch(() => null),
  ]);

  return (
    <section aria-label="Today" className="bc-stack">
      <header className="bc-head">
        <div className="bc-head-top">
          <h2 className="bc-title">{firstName ? `Ready for nets, ${firstName}?` : 'Ready for nets?'}</h2>
          <span className="bc-day">{weekday}</span>
        </div>
        <p data-cricket-thought className="bc-thought">{quoteFor(today)}</p>
      </header>

      {fix?.fixLabel ? (() => {
        // The card shows a validated short answer, never the paragraph. Older clips with no answer get the safe default.
        const card = oneFixFor((rows[0]?.result_json as { oneFix?: unknown } | undefined)?.oneFix, fix.fixLabel);
        const delta = fix.before != null ? fix.mark - fix.before : null;
        const chips = [`Mark ${fix.mark}`, ...(delta != null && delta !== 0 ? [delta > 0 ? `Up ${delta}` : `Down ${Math.abs(delta)}`] : [])];
        return <OneFixCard fix={card} bullets={whyBullets(card, null)} chips={chips} thumb={thumb} />;
      })() : (
        <div className="hero-strip one-fix-card">
          <div className="one-fix-body">
            <LastSessionThumb src={thumb} />
            <div className="one-fix-copy">
              <h2 className="hero-kicker">Your one fix</h2>
              <p className="hero-title">Film one clip to get one clear fix.</p>
            </div>
          </div>
          <span className="one-fix-ctas">
            <Link href="/analyse" className="app-lime-btn">Film a clip</Link>
          </span>
        </div>
      )}

      <div className="bc-section">
        <h3 className="bc-section-head">This week at nets</h3>
        <div className="bc-rows">
          <div className="bc-row"><span className="bc-row-main">Nets sessions</span><span className="stat-num bc-row-num">{sessions}</span></div>
          <Link href="/launch-scores" aria-label="Scores earned this week. Open Scores and rewards" className="bc-row"><span className="bc-row-main">Scores earned</span><span className="stat-num bc-row-num" style={{ color: '#C6FF1A' }}>{scoresThisWeek}</span></Link>
        </div>
      </div>

      <div className="bc-rows today-actions">
        {coachAiOpen && (
          <Link href="/companion" data-today-row="coach-ai" className="bc-row today-action">
            <span className="bc-ico" style={{ color: '#C6FF1A' }}><AppIcon name="chat" size={22} stroke={1.9} /></span>
            <span className="bc-row-main">
              <strong>Ask Coach AI</strong>
              <span className="bc-sub">Ask anything about your game</span>
            </span>
            <span className="bc-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
          </Link>
        )}
        <Link href={nextUp?.href ?? '/analyse'} data-today-row="next-up" className="bc-row today-action">
          <span className="bc-ico" style={{ color: '#2DD4BF' }}><AppIcon name="cal" size={22} stroke={1.9} /></span>
          <span className="bc-row-main">
            <strong>Next up: {nextUp?.title ?? 'Film a clip'}</strong>
            <span className="bc-sub">{nextUp?.detail || 'Your next session'}</span>
          </span>
          <span className="bc-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
        </Link>
      </div>
    </section>
  );
}
