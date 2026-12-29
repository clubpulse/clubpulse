import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { describeKind, sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { AppIcon } from '@/components/app/AppIcon';
import { MarkSpark } from '@/components/home/MarkSpark';
import './player-app.css';

type Row = { id: string; created_at: string; session_id?: string | null; result_json: Partial<SavedAnalysis> | null };
const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(iso));

/** Home > Progress for a player, as in the design: the technique mark, the one fix, and recent sessions. Real clips only. */
export async function PlayerProgress({ userId }: { userId: string }) {
  const admin = createAdminClient();
  const selected = await admin.from('analysis_results').select('id, created_at, session_id, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30);
  const data = selected.error
    ? (await admin.from('analysis_results').select('id, created_at, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30)).data
    : selected.data;
  const rows = ((data ?? []) as Row[]).filter((r) => r.result_json && typeof r.result_json.overall === 'number' && Array.isArray(r.result_json.metrics));
  const latest = rows[0]?.result_json as SavedAnalysis | undefined;
  const before = latest ? rows.slice(1).map((r) => r.result_json as SavedAnalysis).find((r) => sameKind(latest, r)) ?? null : null;
  const fix = latest ? pickFix(latest, before) : null;
  const delta = fix && fix.before != null ? fix.mark - fix.before : null;
  const kindMarks = latest
    ? rows.filter((r) => sameKind(latest, r.result_json as SavedAnalysis)).slice(0, 8).map((r) => Math.round(r.result_json!.overall as number)).reverse()
    : [];

  return (
    <ProgressView
      fixture={false}
      mark={fix ? { value: fix.mark, delta, fixLabel: fix.fixLabel ?? null } : null}
      clipCount={rows.length}
      sessions={rows.slice(0, 8).map((r) => ({
        id: r.id,
        date: when(r.created_at),
        mark: Math.round(r.result_json!.overall as number),
        kind: describeKind(r.result_json as SavedAnalysis),
        href: r.session_id ? `/sessions/${r.session_id}` : `/sessions/r-${r.id}`,
      }))}
      marks={kindMarks}
    />
  );
}

export type ProgressViewProps = {
  /** True only in the development preview, where every figure is a synthetic fixture. Never set from real data. */
  fixture: boolean;
  mark: { value: number; delta: number | null; fixLabel: string | null } | null;
  clipCount: number;
  sessions: Array<{ id: string; date: string; mark: number; kind?: string; href?: string }>;
  /** Same-kind Technique Marks, oldest first. Shown only when there are three or more. */
  marks?: number[];
};

/** Presentation only: every figure arrives already calculated. */
export function ProgressView({ fixture, mark, clipCount, sessions, marks = [] }: ProgressViewProps) {
  return (
    <section aria-label="Progress" className="v8-today">
      {fixture && <p className="pa-fixture-note">Illustrative fixture data for the development preview. These are not real measurements.</p>}
      <header className="v8-mast">
        <div className="v8-mast-copy">
          <p className="v8-eyebrow" data-tone="lime">Technique Mark</p>
          <h2 className="v8-h1">{mark ? 'Your technique, session by session.' : 'No mark yet.'}</h2>
          <p className="v8-thought">{mark ? 'Marks come from your analysed clips. Each mark is out of 100.' : 'Film one clip to get your first mark.'}</p>
        </div>
        <dl className="v8-week" aria-label="Progress summary">
          <div><dt>Clips analysed</dt><dd className="v8-num"><Link href="/development" aria-label={`${clipCount} clips analysed. See where my marks are heading`}>{clipCount}</Link></dd></div>
        </dl>
      </header>

      <div className="v8-report">
        <div className="v8-report-mark">
          {mark ? (
            <>
              <p className="v8-eyebrow">Latest mark</p>
              <p className="v8-mark">
                <span className="v8-num v8-mark-n">{mark.value}</span>
                <span className="v8-mark-l">out of 100</span>
                {mark.delta != null && mark.delta !== 0 && <span className="v8-num v8-delta" data-delta={mark.delta > 0 ? 'up' : 'down'}>{mark.delta > 0 ? `Up ${mark.delta}` : `Down ${Math.abs(mark.delta)}`}</span>}
              </p>
              {mark.fixLabel && <p className="v8-drill">Priority fix: <strong>{mark.fixLabel}</strong></p>}
              <MarkSpark marks={marks} label="Mark, same kind of clip" />
              <Link href={sessions[0]?.href ?? '/analyse'} className="v8-btn" data-variant="primary">Open my last clip</Link>
            </>
          ) : (
            <>
              <p className="v8-focus-title">Film one clip to get your first mark.</p>
              <Link href="/analyse" className="v8-btn" data-variant="primary">Film a clip</Link>
            </>
          )}
        </div>
        <div className="v8-report-hist">
          <div className="v8-section-head"><h3 className="v8-eyebrow">Recent sessions</h3><span className="v8-eyebrow" style={{ letterSpacing: '.06em', textTransform: 'none' }}>Mark, 0 to 100</span></div>
          {sessions.length === 0 ? (
            <p className="v8-drill" style={{ paddingTop: 16 }}>Analysed sessions will appear here.</p>
          ) : (
            <>
            {clipCount > sessions.length ? <p className="v8-drill" style={{ paddingTop: 12 }}>Showing the latest {sessions.length} of {clipCount} analysed clips. Marks are estimates from each clip.</p> : <p className="v8-drill" style={{ paddingTop: 12 }}>Marks are estimates from each analysed clip.</p>}
            <ol className="v8-hist">
              {sessions.map((r) => (
                <li key={r.id}>
                  <Link href={r.href ?? `/sessions/r-${r.id}`} className="v8-hist-row" aria-label={`${r.date}, ${r.kind ?? 'technique'} analysis, technique mark ${r.mark} out of 100. Open the saved result`}>
                    <span className="v8-hist-date">{r.date}{r.kind ? <small>{r.kind}</small> : null}</span>
                    <span className="v8-hist-bar" aria-hidden><i style={{ width: `${Math.max(0, Math.min(100, r.mark))}%` }} /></span>
                    <span className="v8-num v8-hist-n">{r.mark}</span>
                  </Link>
                </li>
              ))}
            </ol>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
