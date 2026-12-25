import Link from 'next/link';
import type { CSSProperties } from 'react';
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

const display = "'Bricolage Grotesque', sans-serif";
const row: CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, minHeight: 64, padding: '10px 14px', borderRadius: 16, background: '#121A36', textDecoration: 'none', color: '#fff' };
const iconBox = (tint: string): CSSProperties => ({ flexShrink: 0, width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', background: tint });
const tile: CSSProperties = { flex: 1, minWidth: 0, background: '#121A36', borderRadius: 16, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 2 };

/**
 * Home > Today for a player: greeting and one quiet cricket thought, the lime One Fix, this week at nets, then Ask Coach AI and
 * Next up. Reads fail open, so a missing table only makes a number smaller.
 */
export async function TodayPlayer({ userId, firstName, scoresThisWeek, nextUp }: { userId: string; firstName: string; scoresThisWeek: number; nextUp: { title: string; detail: string; href: string } | null }) {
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
    <section aria-label="Today" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
          <h2 style={{ margin: 0, fontFamily: display, fontWeight: 800, fontSize: 20, lineHeight: 1.2, color: '#fff' }}>{firstName ? `Ready for nets, ${firstName}?` : 'Ready for nets?'}</h2>
          <span style={{ flexShrink: 0, fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>{weekday}</span>
        </div>
        <p data-cricket-thought style={{ margin: '6px 0 0', fontSize: 13, lineHeight: 1.45, color: 'rgba(255,255,255,.82)', textWrap: 'pretty' }}>{quoteFor(today)}</p>
      </div>

      {fix?.fixLabel ? (() => {
        // The card shows a validated short answer, never the paragraph. Older clips with no answer get the safe default.
        const card = oneFixFor((rows[0]?.result_json as { oneFix?: unknown } | undefined)?.oneFix, fix.fixLabel);
        const delta = fix.before != null ? fix.mark - fix.before : null;
        const chips = [`Mark ${fix.mark}`, ...(delta != null && delta !== 0 ? [delta > 0 ? `Up ${delta}` : `Down ${Math.abs(delta)}`] : [])];
        return <OneFixCard fix={card} bullets={whyBullets(card, null)} chips={chips} thumb={thumb} />;
      })() : (
        <div className="app-card app-lime" style={{ padding: '12px 14px', borderRadius: 20, gap: 8 }}>
          <div style={{ display: 'flex', gap: 12, alignItems: 'stretch' }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="app-eyebrow">YOUR ONE FIX FOR NETS</span>
              <span className="app-big" style={{ fontSize: 20, textWrap: 'balance' }}>Film one clip to get one clear fix.</span>
              <Link href="/analyse" className="app-ink-pill" style={{ marginTop: 4 }}>Film a clip</Link>
            </div>
            <LastSessionThumb src={thumb} />
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.6)' }}>THIS WEEK AT NETS</span>
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={tile}><b style={{ fontFamily: display, fontWeight: 800, fontSize: 28, lineHeight: 1.1, color: '#fff' }}>{sessions}</b><span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>Nets sessions</span></div>
          <Link href="/launch-scores" aria-label="Scores earned this week. Open Scores and rewards" style={{ ...tile, textDecoration: 'none' }}><b style={{ fontFamily: display, fontWeight: 800, fontSize: 28, lineHeight: 1.1, color: '#C6FF1A' }}>{scoresThisWeek}</b><span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>Scores earned</span></Link>
        </div>
      </div>

      <Link href="/companion" data-today-row="coach-ai" style={row}>
        <span style={iconBox('rgba(198,255,26,0.14)')}><span style={{ color: '#C6FF1A', display: 'inline-flex' }}><AppIcon name="chat" size={22} stroke={1.9} /></span></span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <strong style={{ fontSize: 16 }}>Ask Coach AI</strong>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>Ask anything about your game</span>
        </span>
        <span style={{ color: '#C6FF1A', display: 'inline-flex', transform: 'rotate(-90deg)' }}><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
      </Link>

      <Link href={nextUp?.href ?? '/analyse'} data-today-row="next-up" style={row}>
        <span style={iconBox('rgba(45,212,191,0.14)')}><span style={{ color: '#2DD4BF', display: 'inline-flex' }}><AppIcon name="cal" size={22} stroke={1.9} /></span></span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <strong style={{ fontSize: 16 }}>Next up: {nextUp?.title ?? 'Film a clip'}</strong>
          <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.7)' }}>{nextUp?.detail || 'Your next session'}</span>
        </span>
        <span style={{ color: '#2DD4BF', display: 'inline-flex', transform: 'rotate(-90deg)' }}><AppIcon name="chevron" size={18} stroke={2.4} draw={false} /></span>
      </Link>
    </section>
  );
}
