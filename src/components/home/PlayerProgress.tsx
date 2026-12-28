import Link from 'next/link';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { analysisCountText, analysisHref } from '@/lib/home/player-home';
import { loadAnalyses } from '@/lib/home/player-home.server';
import { TECHNIQUE_ASSESSMENT_NAME, TECHNIQUE_ASSESSMENT_NOTE } from '@/lib/analysis/terminology';
import { ActionLink, EmptyState, ErrorState, MeasurementNote, Panel, SectionHeading, StatList, StatRow, StatusLabel } from '@/components/app/kit';

const when = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(iso));

/**
 * Home > Progress for a player: the technique assessment, the technical focus, the true number of analyses, and recent
 * clips that each open their own result. Real clips only; a failed read says so instead of showing zero.
 */
export async function PlayerProgress({ userId }: { userId: string }) {
  const analyses = await loadAnalyses(userId);
  const rows = analyses.state === 'ok' ? analyses.data.rows : [];
  const latest = rows[0]?.result_json as SavedAnalysis | undefined;
  const before = latest ? rows.slice(1).map((r) => r.result_json as SavedAnalysis).find((r) => sameKind(latest, r)) ?? null : null;
  const fix = latest ? pickFix(latest, before) : null;
  const delta = fix && fix.before != null ? fix.mark - fix.before : null;

  return (
    <section aria-label="Progress" className="bc-stack">
      <Panel accent="#FBBF24" label={TECHNIQUE_ASSESSMENT_NAME}>
        <SectionHeading level={3} note="From your latest clip">{TECHNIQUE_ASSESSMENT_NAME}</SectionHeading>
        {analyses.state === 'error' ? (
          <ErrorState title="We could not load your analyses" action={<ActionLink href="/dashboard?seg=progress" variant="secondary">Try again</ActionLink>}>Your analyses are safe. This is a problem loading them just now.</ErrorState>
        ) : fix ? (
          <div className="k-stack">
            <p className="hero-numbers">
              <span className="stat-num hero-mark">{fix.mark}</span>
              {delta != null && delta !== 0 && <span className="stat-num hero-delta" data-delta={delta > 0 ? 'up' : 'down'}>{delta > 0 ? `Up ${delta}` : `Down ${Math.abs(delta)}`} on the previous clip of this kind</span>}
            </p>
            {fix.fixLabel && <p className="hero-drill">Technical focus: {fix.fixLabel}</p>}
            <Link href={analysisHref(rows[0])} className="app-arrow-link">Open my latest result</Link>
            <MeasurementNote title="How this is measured">{TECHNIQUE_ASSESSMENT_NOTE}</MeasurementNote>
          </div>
        ) : (
          <EmptyState title="No technique assessment yet" action={<ActionLink href="/analyse">Film a clip</ActionLink>}>Film one clip from the side with your whole body in frame to get your first assessment.</EmptyState>
        )}
      </Panel>

      <Panel label="Clips">
        <StatList>
          <StatRow
            label="Clips analysed" href="/development"
            sub={analyses.state === 'ok' ? analysisCountText(analyses.data.total, rows.length).sub : undefined}
            value={analyses.state === 'ok' ? analyses.data.total : analyses.state === 'empty' ? 0 : <StatusLabel tone="attention">Unavailable</StatusLabel>}
          />
        </StatList>
      </Panel>

      {rows.length > 0 && (
        <Panel label="Recent clips">
          <SectionHeading level={3}>Recent clips</SectionHeading>
          <StatList>
            {rows.slice(0, 5).map((r) => (
              <StatRow key={r.id} href={analysisHref(r)} label={`${when(r.created_at)} · ${(r.result_json?.mode === 'bowling' ? 'Bowling' : 'Batting')} clip`} sub={`${TECHNIQUE_ASSESSMENT_NAME} ${Math.round(r.result_json!.overall as number)}`} value="Open" />
            ))}
          </StatList>
        </Panel>
      )}
    </section>
  );
}
