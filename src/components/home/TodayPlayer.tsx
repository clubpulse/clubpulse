import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { daysAgoIso } from '@/lib/utils/dates';
import { momentumLine, quoteFor } from '@/lib/home/today';

const card = { background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 20, padding: 20 } as const;
const eyebrow = { fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)', margin: 0 } as const;
const heading = { fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, letterSpacing: '-0.02em', color: '#fff', margin: '6px 0 0' } as const;
const link = { display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 10, color: '#C6FF1A', fontWeight: 700, textDecoration: 'none' } as const;

type Row = { created_at: string; coaching_paragraph: string | null; result_json: Partial<SavedAnalysis> | null };

/** Home > Today for a player: Quote of the Day, Your One Fix, Ask Coach AI, This Week's Momentum, Next Up. */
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
    <section aria-label="Today" className="app-today" style={{ display: 'grid', gap: 14 }}>
      <div style={card}>
        <p style={eyebrow}>Cricket quote of the day</p>
        <p style={{ ...heading, fontSize: 22, lineHeight: 1.25, color: '#F0E2BE' }}>{quoteFor(today)}</p>
      </div>
      <div style={card}>
        <p style={eyebrow}>Your one fix</p>
        {fix?.fixLabel ? (
          <>
            <p style={{ ...heading, fontSize: 26 }}>{fix.fixLabel}</p>
            {rows[0]?.coaching_paragraph ? <p style={{ margin: '8px 0 0', color: 'rgba(255,255,255,0.8)', lineHeight: 1.5 }}>{rows[0].coaching_paragraph}</p> : null}
            <Link href="/academy/plan" style={link}>Turn it into a drill</Link>
          </>
        ) : (
          <>
            <p style={{ ...heading, fontSize: 22 }}>Film one clip to get one clear fix.</p>
            <Link href="/analyse" style={link}>Film a clip</Link>
          </>
        )}
      </div>
      <div style={card}>
        <p style={eyebrow}>Ask Coach AI</p>
        <p style={{ ...heading, fontSize: 20 }}>Ask anything about your game.</p>
        <Link href="/companion" style={link}>Open Coach AI</Link>
      </div>
      <div style={card}>
        <p style={eyebrow}>This week&apos;s momentum</p>
        <p style={{ ...heading, fontSize: 20 }}>{m.label}</p>
      </div>
      <div style={card}>
        <p style={eyebrow}>Next up</p>
        {nextUp ? (
          <>
            <p style={{ ...heading, fontSize: 20 }}>{nextUp.title}</p>
            <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,0.75)' }}>{nextUp.detail}</p>
            <Link href={nextUp.href} style={link}>Open</Link>
          </>
        ) : (
          <>
            <p style={{ ...heading, fontSize: 20 }}>Film a clip</p>
            <Link href="/analyse" style={link}>Start</Link>
          </>
        )}
      </div>
    </section>
  );
}
