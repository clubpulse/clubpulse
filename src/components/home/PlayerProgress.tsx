import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { ListRow } from '@/components/app/blocks';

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
    <section aria-label="Progress" className="bc-stack">
      <div className="hero-strip" style={{ ['--bar' as string]: '#FBBF24' }}>
        <div className="one-fix-copy">
          <h2 className="hero-kicker" style={{ color: '#FBBF24' }}>Technique Mark</h2>
          {fix ? (
            <>
              <p className="hero-numbers">
                <span className="stat-num hero-mark">{fix.mark}</span>
                {delta != null && delta !== 0 && <span className="stat-num hero-delta" data-delta={delta > 0 ? 'up' : 'down'}>{delta > 0 ? `Up ${delta}` : `Down ${Math.abs(delta)}`}</span>}
              </p>
              {fix.fixLabel && <p className="hero-drill">Priority fix: {fix.fixLabel}</p>}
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
      <div className="bc-rows">
        <Link href="/development" className="bc-row">
          <span className="bc-row-main"><strong>Clips analysed</strong><span className="bc-sub">Where my marks are heading</span></span>
          <span className="stat-num bc-row-num">{rows.length}</span>
        </Link>
      </div>
      {rows.length > 0 && (
        <div className="bc-section">
          <h3 className="bc-section-head">Recent sessions</h3>
          <div className="bc-rows">
            {rows.slice(0, 4).map((r) => (
              <ListRow key={r.id} href="/analyse" icon="clip" color="#FBBF24" title={`${when(r.created_at)} · Net clip analysis`} sub={`Technique mark ${Math.round(r.result_json!.overall as number)}`} tag="Open" />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
