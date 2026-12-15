import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import type { SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';

import { parseOneFix } from '@/lib/coach/one-fix';

type Row = { coaching_paragraph: string | null; result_json: Partial<SavedAnalysis> | null };

/** The top of the Analysis page, from the App Dashboard design: the priority fix, three measures, and the coach review button. Same data as Home. */
export async function AnalysisLead({ userId }: { userId: string }) {
  const admin = createAdminClient();
  const { data } = await admin.from('analysis_results').select('coaching_paragraph, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(10);
  const rows = ((data ?? []) as Row[]).filter((r) => r.result_json && typeof r.result_json.mode === 'string' && typeof r.result_json.overall === 'number' && Array.isArray(r.result_json.metrics));
  const latest = rows[0]?.result_json as SavedAnalysis | undefined;
  const fix = latest ? pickFix(latest, null) : null;
  const measures = latest ? latest.metrics.filter((m) => !m.excused).slice(0, 3) : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '980px' }}>
      <div className="app-card" style={{ border: '1px solid rgba(251,191,36,0.35)', borderRadius: '16px', padding: '16px', gap: '6px' }}>
        <span className="app-eyebrow" style={{ color: '#FBBF24' }}>PRIORITY FIX</span>
        {fix?.fixLabel ? (
          <>
            <span style={{ fontSize: '15px', fontWeight: 600, lineHeight: 1.4 }}>{fix.fixLabel}</span>
            <span style={{ fontSize: '13px', lineHeight: 1.45, color: 'rgba(255,255,255,0.75)' }}>{parseOneFix((rows[0]?.result_json as { oneFix?: unknown } | null)?.oneFix)?.why ?? 'One fix at a time. Your drills are lined up in Academy.'}</span>
          </>
        ) : (
          <>
            <span style={{ fontSize: '15px', fontWeight: 600, lineHeight: 1.4 }}>Film one clip to get one clear fix.</span>
            <span style={{ fontSize: '13px', lineHeight: 1.45, color: 'rgba(255,255,255,0.75)' }}>One fix at a time. Three drills are lined up in Academy.</span>
          </>
        )}
      </div>
      {measures.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}>
          {measures.map((m) => (
            <div key={m.key} style={{ padding: '12px', borderRadius: '14px', background: '#121A36' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(255,255,255,0.72)' }}>{m.label}</div>
              <div style={{ fontSize: '16px', fontWeight: 700, marginTop: '4px', fontVariantNumeric: 'tabular-nums', color: m.score < 50 ? '#FBBF24' : '#fff' }}>{Math.round(m.score)}</div>
            </div>
          ))}
        </div>
      )}
      <Link href="/coaching" className="app-ink-pill" style={{ alignSelf: 'stretch', justifyContent: 'center', minHeight: '50px', background: '#C6FF1A', color: '#0A1024', fontSize: '15px', fontWeight: 700, borderRadius: '999px' }}>Request a paid Coach Clip Review</Link>
    </div>
  );
}
