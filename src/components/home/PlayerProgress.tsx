import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { AppIcon } from '@/components/app/AppIcon';
import './player-app.css';

type Row = { id: string; created_at: string; result_json: Partial<SavedAnalysis> | null };
const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(iso));

/** Home > Progress for a player, as in the design: the technique mark, the one fix, and recent sessions. Real clips only. */
export async function PlayerProgress({ userId }: { userId: string }) {
  const { data } = await createAdminClient().from('analysis_results').select('id, created_at, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30);
  const rows = ((data ?? []) as Row[]).filter((r) => r.result_json && typeof r.result_json.overall === 'number' && Array.isArray(r.result_json.metrics));
  const latest = rows[0]?.result_json as SavedAnalysis | undefined;
  const before = latest ? rows.slice(1).map((r) => r.result_json as SavedAnalysis).find((r) => sameKind(latest, r)) ?? null : null;
  const fix = latest ? pickFix(latest, before) : null;
  const delta = fix && fix.before != null ? fix.mark - fix.before : null;

  return (
    <ProgressView
      fixture={false}
      mark={fix ? { value: fix.mark, delta, fixLabel: fix.fixLabel ?? null } : null}
      clipCount={rows.length}
      sessions={rows.slice(0, 4).map((r) => ({ id: r.id, date: when(r.created_at), mark: Math.round(r.result_json!.overall as number) }))}
    />
  );
}

export type ProgressViewProps = {
  /** True only in the development preview, where every figure is a synthetic fixture. Never set from real data. */
  fixture: boolean;
  mark: { value: number; delta: number | null; fixLabel: string | null } | null;
  clipCount: number;
  sessions: Array<{ id: string; date: string; mark: number }>;
};

/** Presentation only: every figure arrives already calculated. */
export function ProgressView({ fixture, mark, clipCount, sessions }: ProgressViewProps) {
  return (
    <section aria-label="Progress" className="bc-stack">
      {fixture && <p className="pa-fixture-note">Illustrative fixture data for the development preview. These are not real measurements.</p>}
      <div className="pa-two">
      <div className="pa-col">
      <div className="pa-mark-panel">
        <div className="pa-mark-body">
          <h2 className="pa-mark-kicker">Technique Mark</h2>
          {mark ? (
            <>
              <p className="hero-numbers">
                <span className="stat-num hero-mark">{mark.value}</span>
                {mark.delta != null && mark.delta !== 0 && <span className="stat-num hero-delta" data-delta={mark.delta > 0 ? 'up' : 'down'}>{mark.delta > 0 ? `Up ${mark.delta}` : `Down ${Math.abs(mark.delta)}`}</span>}
              </p>
              {mark.fixLabel && <p className="pa-mark-fix">Priority fix: <strong>{mark.fixLabel}</strong></p>}
              <Link href="/analyse" className="app-arrow-link">Open my last clip</Link>
            </>
          ) : (
            <>
              <p className="hero-title">Film one clip to get your first mark.</p>
              <Link href="/analyse" className="app-arrow-link">Film a clip</Link>
            </>
          )}
        </div>
      </div>
      <Link href="/development" className="pa-row pa-count">
        <span><span className="pa-title">Clips analysed</span><span className="pa-meta">Where my marks are heading</span></span>
        <span className="pa-num">{clipCount}</span>
        <span className="pa-go"><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>
      </Link>
      </div>
      <div className="pa-col">
      {sessions.length > 0 && (
        <div className="bc-section">
          <h3 className="bc-section-head">Recent sessions</h3>
          <div className="pa-list">
            <div className="pa-history-head" aria-hidden><span>Date</span><span>Session</span><span>Mark</span><span /></div>
            {sessions.map((r) => (
              <Link key={r.id} href="/analyse" className="pa-row pa-history" aria-label={`${r.date}, net clip analysis, technique mark ${r.mark}. Open`}>
                <span className="pa-date">{r.date}</span>
                <span className="pa-title">Net clip analysis</span>
                <span className="pa-num">{r.mark}</span>
                <span className="pa-go"><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>
              </Link>
            ))}
          </div>
        </div>
      )}
      </div>
      </div>
    </section>
  );
}
