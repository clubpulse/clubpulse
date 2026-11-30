import type { HeadCoachView as View } from '@/lib/club-dashboard/types';
import { PillarStrip } from '../PillarStrip';
import { PillarTrendChart } from '../PillarTrendChart';
import { Chip, Kpi, KpiGrid, Panel, TableWrap, Td, Th } from '../ui';

export function HeadCoachView({ view }: { view: View }) {
  const latest = view.trend[view.trend.length - 1];
  return (
    <div className="flex flex-col gap-4">
      <PillarStrip values={{ technique: latest.technique, wellness: latest.wellness, academy: latest.academy }} />
      <KpiGrid>
        <Kpi label="Age groups improving" value={view.totals.improving} hint="Up 2 points or more in 4 weeks" tone="green" />
        <Kpi label="Age groups stalling" value={view.totals.stalling} hint="Under 2 points in 4 weeks" tone="gold" />
        <Kpi label="Sessions reviewed" value={view.totals.sessionsReviewed} hint="By all coaches, last 8 weeks" />
        <Kpi label="Drills set" value={view.totals.drillsSet} hint="By all coaches, last 8 weeks" />
      </KpiGrid>
      <Panel title="Pillar trends" note="Club-wide average, 0 to 100, last 8 weeks">
        <PillarTrendChart trend={view.trend} />
      </Panel>
      <Panel title="Age groups: improving or stalling" note="Overall score, change over 4 weeks">
        <TableWrap>
          <thead><tr><Th>Age group</Th><Th right>Squad</Th><Th right>Score</Th><Th right>4-week change</Th><Th>Status</Th></tr></thead>
          <tbody>
            {view.ageGroups.map((g) => (
              <tr key={g.ageGroup}>
                <Td><span className="font-bold">{g.ageGroup}</span></Td>
                <Td right>{g.squadSize}</Td>
                <Td right>{g.current}</Td>
                <Td right>{g.change4Weeks > 0 ? '+' : ''}{g.change4Weeks}</Td>
                <Td><Chip tone={g.status === 'improving' ? 'green' : 'gold'}>{g.status === 'improving' ? 'Improving' : 'Stalling'}</Chip></Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Panel>
      <Panel title="Coach activity" note="Last 8 weeks">
        <TableWrap>
          <thead><tr><Th>Coach</Th><Th>Age group</Th><Th right>Sessions reviewed</Th><Th right>Drills set</Th></tr></thead>
          <tbody>
            {view.coachActivity.map((c) => (
              <tr key={c.coach}><Td>{c.coach}</Td><Td>{c.ageGroup}</Td><Td right>{c.sessionsReviewed}</Td><Td right>{c.drillsSet}</Td></tr>
            ))}
          </tbody>
        </TableWrap>
      </Panel>
    </div>
  );
}
