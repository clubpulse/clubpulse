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
import { LastSessionThumb, type FootageState } from '@/components/home/LastSessionThumb';
import { MarkSpark } from '@/components/home/MarkSpark';
import './player-app.css';
import { oneFixFor, whyBullets } from '@/lib/coach/one-fix';
import { describeKind } from '@/lib/analysis/compare';

type Row = { id: string; created_at: string; session_id?: string | null; coaching_paragraph: string | null; result_json: Partial<SavedAnalysis> | null };
const sessionHref = (id: string, sessionId?: string | null) => (sessionId ? `/sessions/${sessionId}` : `/sessions/r-${id}`);
const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(iso));


/**
 * Home > Today for a player: greeting and one quiet cricket thought, the lime One Fix, this week at nets, then Ask Coach AI and
 * Next up. Reads fail open, so a missing table only makes a number smaller.
 */
export async function TodayPlayer({ userId, firstName, scoresThisWeek, nextUp }: { userId: string; firstName: string; scoresThisWeek: number; nextUp: { title: string; detail: string; href: string } | null }) {
  const admin = createAdminClient();
  const weekAgo = daysAgoIso(7);
  const selected = await admin.from('analysis_results').select('id, created_at, session_id, coaching_paragraph, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30);
  const data = selected.error
    ? (await admin.from('analysis_results').select('id, created_at, coaching_paragraph, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30)).data
    : selected.data;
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

  const card = fix?.fixLabel ? oneFixFor((rows[0]?.result_json as { oneFix?: unknown } | undefined)?.oneFix, fix.fixLabel) : null;
  const delta = fix && fix.before != null ? fix.mark - fix.before : null;
  const chips = fix ? [`Mark ${fix.mark}`, ...(delta != null && delta !== 0 ? [delta > 0 ? `Up ${delta} from last session` : `Down ${Math.abs(delta)} from last session`] : [])] : [];
  const kindMarks = latest
    ? rows.filter((r) => sameKind(latest, r.result_json as SavedAnalysis)).slice(0, 8).map((r) => Math.round((r.result_json as SavedAnalysis).overall)).reverse()
    : [];
  const recent = rows.slice(0, 4).map((r) => ({
    id: r.id,
    date: when(r.created_at),
    mark: Math.round((r.result_json as SavedAnalysis).overall),
    kind: describeKind(r.result_json as SavedAnalysis),
    href: sessionHref(r.id, r.session_id),
  }));
  return <TodayView firstName={firstName} weekday={weekday} thought={quoteFor(today)} fix={card ? { card, bullets: whyBullets(card, null), chips } : null} thumb={thumb} footage={fix ? 'unavailable' : 'none'} sessions={sessions} scoresThisWeek={scoresThisWeek} nextUp={nextUp} marks={kindMarks} recent={recent} />;
}

export type TodayViewProps = {
  firstName: string; weekday: string; thought: string;
  fix: { card: ReturnType<typeof oneFixFor>; bullets: string[]; chips: string[] } | null;
  thumb: string | null; footage?: FootageState; poster?: string | null; sessions: number; scoresThisWeek: number; nextUp: { title: string; detail: string; href: string } | null;
  /** Same-kind Technique Marks, oldest first. Shown only when there are three or more. */
  marks?: number[];
  /** Recent analysed clips, newest first. Real marks only. */
  recent?: Array<{ id: string; date: string; mark: number; kind?: string; href?: string }>;
};

/** British long date for an ISO date such as 2026-05-02 ("2 May 2026"); anything else is returned unchanged. */
function britishDate(v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return v;
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
}

/** Presentation only: every value arrives as a prop, nothing is read or calculated here. */
export function TodayView({ firstName, weekday, thought, fix, thumb, footage, poster, sessions, scoresThisWeek, nextUp, marks = [], recent = [] }: TodayViewProps) {
  return (
    <section aria-label="Today" className="v8-today">
      <header className="v8-mast">
        <div className="v8-mast-copy">
          <p className="v8-eyebrow" data-tone="lime">{weekday}</p>
          <h2 className="v8-h1">{firstName ? `Ready for nets, ${firstName}?` : 'Ready for nets?'}</h2>
          <p data-cricket-thought className="v8-thought">{thought}</p>
        </div>
        <dl className="v8-week" aria-label="This week at nets">
          <div><dt>Nets sessions, last 7 days</dt><dd className="v8-num">{sessions}</dd></div>
          <div><dt>Scores this week</dt><dd className="v8-num"><Link href="/launch-scores" aria-label={`${scoresThisWeek} Scores earned this week. Open Scores and rewards`}>{scoresThisWeek}</Link></dd></div>
        </dl>
      </header>

      {marks.length >= 3 ? <MarkSpark marks={marks} label="Mark, same kind of clip" /> : null}

      {fix ? (
        <OneFixCard fix={fix.card} bullets={fix.bullets} chips={fix.chips} thumb={thumb} footage={footage ?? 'unavailable'} poster={poster} />
      ) : (
        <div className="v8-focus one-fix-card" data-footage="empty">
          <div className="v8-focus-body">
            <div className="v8-focus-empty">
              <h2 className="v8-eyebrow" data-tone="lime">Technical focus</h2>
              <p className="v8-focus-title">Film one clip to get your first technical focus.</p>
              <p className="v8-drill">Your Technique Mark and focus appear here once a clip has been analysed.</p>
            </div>
            <span className="v8-focus-ctas"><Link href="/analyse" className="v8-btn" data-variant="primary">Film a clip</Link></span>
          </div>
        </div>
      )}

      <div className="v8-home-split">
        <div className="v8-next">
          <div>
            <div className="v8-section-head"><h3 className="v8-eyebrow">Coach AI</h3></div>
            <ul className="v8-list">
              <li><Link href="/companion" data-today-row="coach-ai" className="v8-row">
                <span className="v8-row-ico"><AppIcon name="chat" size={20} stroke={1.9} /></span>
                <span><strong>Ask Coach AI</strong><small>Ask anything about your game</small></span>
                <span className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
              </Link></li>
            </ul>
          </div>
          <div>
            <div className="v8-section-head"><h3 className="v8-eyebrow">Next up</h3></div>
            <ul className="v8-list">
              <li><Link href={nextUp?.href ?? '/analyse'} data-today-row="next-up" className="v8-row">
                <span className="v8-row-ico"><AppIcon name="cal" size={20} stroke={1.9} /></span>
                <span><strong>{nextUp?.title ?? 'Film a clip'}</strong><small>{britishDate(nextUp?.detail || '') || 'Your next session'}</small></span>
                <span className="v8-row-go"><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
              </Link></li>
            </ul>
          </div>
        </div>

        <section className="v8-home-sessions" aria-label="Recent sessions">
          <div className="v8-section-head"><h3 className="v8-eyebrow">Recent sessions</h3><span className="v8-eyebrow">Mark, 0 to 100</span></div>
          {recent.length === 0 ? (
            <p className="v8-drill">Analysed sessions will appear here.</p>
          ) : (
            <>
              <p className="v8-drill">Marks are estimates from the analysed clip. Footage appears only when that clip is still available.</p>
              <ol className="v8-hist">
                {recent.map((r) => (
                  <li key={r.id}>
                    <Link href={r.href ?? `/sessions/r-${r.id}`} className="v8-hist-row" aria-label={`${r.date}, ${r.kind ?? 'technique'} analysis, technique mark ${r.mark} out of 100. Open the saved result`}>
                      <span className="v8-hist-date">{r.date}<small>{r.kind ?? 'Technique'}</small></span>
                      <span className="v8-hist-bar" aria-hidden><i style={{ width: `${Math.max(0, Math.min(100, r.mark))}%` }} /></span>
                      <span className="v8-num v8-hist-n">{r.mark}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </>
          )}
        </section>
      </div>

      <nav className="v8-home-more" aria-label="Continue">
        <Link href="/analyse"><span>Film a clip<small>One clear fix from the next analysed clip</small></span><span aria-hidden>Open</span></Link>
        <Link href="/dashboard?seg=progress"><span>Progress<small>{marks.length >= 3 ? `Latest same-kind mark ${marks[marks.length - 1]}` : 'Marks appear after analysed clips'}</small></span><span aria-hidden>Open</span></Link>
        <Link href="/launch-scores"><span>Scores<small>{scoresThisWeek} earned this week</small></span><span aria-hidden>Open</span></Link>
      </nav>
    </section>
  );
}
