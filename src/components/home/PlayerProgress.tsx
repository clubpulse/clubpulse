import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { ListRow } from '@/components/app/blocks';

type Row = { id: string; created_at: string; result_json: Partial<SavedAnalysis> | null };
const display = "'Bricolage Grotesque', sans-serif";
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
    <section aria-label="Progress" className="app-grid">
      <div className="app-card" style={{ border: '1px solid rgba(251,191,36,.35)' }}>
        <span className="app-eyebrow" style={{ color: '#FBBF24' }}>TECHNIQUE MARK</span>
        {fix ? (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontFamily: display, fontWeight: 800, fontSize: 40, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{fix.mark}</span>
              {delta != null && <span style={{ fontSize: 13, fontWeight: 700, color: delta >= 0 ? '#2DD4BF' : '#F472B6' }}>{delta >= 0 ? '+' : ''}{delta} since your last clip</span>}
            </div>
            {fix.fixLabel && <span style={{ fontSize: 14, lineHeight: 1.4, color: 'rgba(255,255,255,.85)' }}>Priority fix: {fix.fixLabel}</span>}
            <Link href="/analyse" className="app-arrow-link">Open my last clip</Link>
          </>
        ) : (
          <>
            <span className="app-big" style={{ fontSize: 20 }}>Film one clip to get your first mark.</span>
            <Link href="/analyse" className="app-arrow-link">Film a clip</Link>
          </>
        )}
      </div>
      <div className="app-card" style={{ border: '1px solid rgba(198,255,26,.3)' }}>
        <span className="app-eyebrow" style={{ color: '#C6FF1A' }}>CLIPS ANALYSED</span>
        <span style={{ fontFamily: display, fontWeight: 800, fontSize: 40, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{rows.length}</span>
        <Link href="/development" className="app-arrow-link">Where my marks are heading</Link>
      </div>
      {rows.length > 0 && (
        <div className="app-wide" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="app-section">Recent sessions</span>
          {rows.slice(0, 4).map((r) => (
            <ListRow key={r.id} href="/analyse" icon="clip" color="#FBBF24" title={`${when(r.created_at)} · Net clip analysis`} sub={`Technique mark ${Math.round(r.result_json!.overall as number)}`} tag="Open" />
          ))}
        </div>
      )}
    </section>
  );
}
