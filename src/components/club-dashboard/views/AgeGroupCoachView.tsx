import type { AgeGroupCoachView as View } from '@/lib/club-dashboard/types';
import { PillarStrip } from '../PillarStrip';
import { ConfidenceChip, EmptyNote, Kpi, KpiGrid, Panel, ScoreBar, TableWrap, Td, Th, availabilityChip, loadChip } from '../ui';

export function AgeGroupCoachView({ view }: { view: View }) {
  const ready = view.players.length > 0;
  return (
    <div className="flex flex-col gap-4">
      <PillarStrip />
      <KpiGrid>
        <Kpi label={`${view.ageGroup} squad`} value={view.squadSize} hint="Players in your squad only" />
        <Kpi label="Squad average" value={view.squadAverage ?? 'No score'} hint="From scored players only" tone="gold" />
        <Kpi label="Drills done" value={`${view.drills.done} of ${view.drills.set}`} hint="Set this week" tone="green" />
        <Kpi label="Available" value={`${view.availability.available} of ${view.squadSize}`} hint={`${view.availability.doubtful} doubtful, ${view.availability.unavailable} unavailable`} tone="muted" />
      </KpiGrid>

      <Panel title="Work with this week" note="Only players with a medium or high confidence read">
        {view.workWith.length === 0 ? <EmptyNote>No one to name this week. A player with low confidence gets no score and no flag.</EmptyNote> : (
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {view.workWith.map((w) => (
              <li key={w.label} className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-white/10 bg-surface-2 px-3 py-2.5">
                <span className="font-bold text-white">{w.label}</span>
                <span className="text-sm text-brand-gold">{w.focus}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Players" note="Score out of 100. Low confidence shows no score and no flag.">
        {!ready ? <EmptyNote>No squad to show.</EmptyNote> : (
          <TableWrap>
            <thead><tr><Th>Player</Th><Th>Score</Th><Th>Confidence</Th><Th right>Drills done</Th><Th>Workload</Th><Th>Availability</Th></tr></thead>
            <tbody>
              {view.players.map((p) => (
                <tr key={p.label}>
                  <Td><span className="font-bold">{p.label}</span></Td>
                  <Td><div className="min-w-[130px]"><ScoreBar score={p.score} /></div></Td>
                  <Td><ConfidenceChip level={p.confidence} /></Td>
                  <Td right>{p.drillsDone} of {p.drillsSet}</Td>
                  <Td><span className="flex flex-wrap items-center gap-1.5">{loadChip(p.load)}<span className="text-xs text-white/50">{p.sessionsThisWeek} this week</span></span></Td>
                  <Td>{availabilityChip(p.availability)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>
    </div>
  );
}
