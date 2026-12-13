import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { daysAgoIso } from '@/lib/utils/dates';
import { momentumLine, quoteFor } from '@/lib/home/today';
import { AppIcon } from '@/components/app/AppIcon';

type Row = { created_at: string; coaching_paragraph: string | null; result_json: Partial<SavedAnalysis> | null };

const display = "'Bricolage Grotesque', sans-serif";

/**
 * Home > Today for a player, laid out as in the SHIFTUP App Dashboard design: the Quote of the Day (Cream),
 * Your One Fix (Lime), Ask Coach AI, This Week's Momentum and Next Up. The data and the wording are the same as before.
 */
export async function TodayPlayer({ userId, scoresThisWeek, nextUp }: { userId: string; scoresThisWeek: number; nextUp: { title: string; detail: string; href: string } | null }) {
  const admin = createAdminClient();
  const weekAgo = daysAgoIso(7);
  const { data } = await admin.from('analysis_results').select('created_at, coaching_paragraph, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30);
  const rows = ((data ?? []) as Row[]).filter((r) => r.result_json && typeof r.result_json.mode === 'string' && typeof r.result_json.overall === 'number' && Array.isArray(r.result_json.metrics));
  const latest = rows[0]?.result_json as SavedAnalysis | undefined;
  const before = latest ? rows.slice(1).map((r) => r.result_json as SavedAnalysis).find((r) => sameKind(latest, r)) ?? null : null;
  const fix = latest ? pickFix(latest, before) : null;
  const clips = rows.filter((r) => r.created_at >= weekAgo).length;
  const m = momentumLine(clips, scoresThisWeek);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());

  return (
    <section aria-label="Today" className="app-grid">
      <figure className="app-card app-wide app-cream" style={{ margin: 0 }}>
        <span className="app-eyebrow">CRICKET QUOTE OF THE DAY</span>
        <blockquote className="app-big" style={{ margin: 0, textWrap: 'pretty' }}>{quoteFor(today)}</blockquote>
      </figure>

      <div className="app-card app-lime">
        <span className="app-eyebrow">YOUR ONE FIX</span>
        {fix?.fixLabel ? (
          <>
            <span className="app-big">{fix.fixLabel}</span>
            {rows[0]?.coaching_paragraph ? <span style={{ fontSize: 14, lineHeight: 1.45 }}>{rows[0].coaching_paragraph}</span> : null}
            <Link href="/academy/plan" className="app-ink-pill">Turn it into a drill</Link>
          </>
        ) : (
          <>
            <span className="app-big">Film one clip to get one clear fix.</span>
            <Link href="/analyse" className="app-ink-pill">Film a clip</Link>
          </>
        )}
      </div>

      <div className="app-card app-ask">
        <span className="app-eyebrow" style={{ color: '#C6FF1A' }}>COACH AI</span>
        <span className="app-big" style={{ fontSize: 20 }}>Ask anything about your game.</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Link href="/companion" className="app-chip">Ask Coach AI</Link>
          <Link href="/analyse" className="app-chip">Open my last clip</Link>
        </div>
        <div className="app-strip">
          <span><b style={{ color: '#fff' }}>{clips}</b><i>Clips this week</i></span>
          <span><b style={{ color: '#C6FF1A' }}>{scoresThisWeek}</b><i>Scores this week</i></span>
        </div>
      </div>

      <div className="app-card app-momentum">
        <span className="app-eyebrow" style={{ color: '#C6FF1A' }}>THIS WEEK’S MOMENTUM</span>
        <span className="app-big" style={{ fontSize: 20 }}>{m.label}</span>
        <div className="app-strip" style={{ marginTop: 'auto' }}>
          <span><b style={{ color: '#C6FF1A', fontFamily: display, fontSize: 26 }}>+{scoresThisWeek}</b><i>Scores this week</i></span>
        </div>
      </div>

      <div className="app-card app-next">
        <span className="app-eyebrow" style={{ color: '#2DD4BF' }}>NEXT UP</span>
        {nextUp ? (
          <>
            <span className="app-big" style={{ fontSize: 20 }}>{nextUp.title}</span>
            <span style={{ color: 'rgba(255,255,255,0.78)', fontSize: 13 }}>{nextUp.detail}</span>
            <Link href={nextUp.href} className="app-arrow-link">Open <AppIcon name="arrow" size={16} stroke={2.2} draw={false} /></Link>
          </>
        ) : (
          <>
            <span className="app-big" style={{ fontSize: 20 }}>Film a clip</span>
            <Link href="/analyse" className="app-arrow-link">Start <AppIcon name="arrow" size={16} stroke={2.2} draw={false} /></Link>
          </>
        )}
      </div>
    </section>
  );
}
