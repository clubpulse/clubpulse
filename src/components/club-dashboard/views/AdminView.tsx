import type { AdminView as View } from '@/lib/club-dashboard/types';
import { PillarStrip } from '../PillarStrip';
import { Chip, Kpi, KpiGrid, Panel, ProgressBar, TableWrap, Td, Th } from '../ui';

const STATUS_TONE = { active: 'green', 'past due': 'red', cancelled: 'muted' } as const;
const INVOICE_TONE = { paid: 'green', open: 'gold', failed: 'red' } as const;

export function AdminView({ view }: { view: View }) {
  const { activeUsers, plan, membership } = view;
  const change = activeUsers.last28Days - activeUsers.previous28Days;
  const maxUsers = Math.max(...view.usage.map((u) => u.activeUsers));
  return (
    <div className="flex flex-col gap-4">
      <PillarStrip />
      <KpiGrid>
        <Kpi label="Active users" value={activeUsers.last28Days} hint={`${change >= 0 ? '+' : ''}${change} on the 28 days before`} tone="green" />
        <Kpi label="Sessions analysed" value={view.usage.reduce((n, u) => n + u.sessionsAnalysed, 0)} hint="Last 8 weeks" />
        <Kpi label="Members" value={membership.total} hint={`${membership.juniors} juniors`} tone="gold" />
        <Kpi label="Seats used" value={`${plan.seatsUsed} of ${plan.seatsIncluded}`} hint={`${plan.name} plan`} tone="muted" />
      </KpiGrid>
      <Panel title="Usage" note="Whole club, last 8 weeks. Counts only.">
        <TableWrap>
          <thead><tr><Th>Week</Th><Th>Active users</Th><Th right>Sessions analysed</Th></tr></thead>
          <tbody>
            {view.usage.map((u) => (
              <tr key={u.week}>
                <Td>{u.week}</Td>
                <Td><div className="flex items-center gap-2"><div className="h-2 w-24 overflow-hidden rounded-full bg-white/10 sm:w-40"><div className="h-full rounded-full bg-brand-sky" style={{ width: `${(u.activeUsers / maxUsers) * 100}%` }} /></div><span className="tabular-nums">{u.activeUsers}</span></div></Td>
                <Td right>{u.sessionsAnalysed}</Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Plan and billing">
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
            <dt className="text-white/55">Plan</dt><dd className="m-0 font-bold text-white">{plan.name}</dd>
            <dt className="text-white/55">Status</dt><dd className="m-0"><Chip tone={STATUS_TONE[plan.status]}>{plan.status}</Chip></dd>
            <dt className="text-white/55">Last invoice</dt><dd className="m-0"><Chip tone={INVOICE_TONE[plan.lastInvoice]}>{plan.lastInvoice}</Chip></dd>
            <dt className="text-white/55">Renews</dt><dd className="m-0 text-white">{plan.renews}</dd>
          </dl>
          <div className="mt-4"><ProgressBar done={plan.seatsUsed} total={plan.seatsIncluded} label="Seats" /></div>
        </Panel>
        <Panel title="Membership" note="Counts by group">
          <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-sm">
            <dt className="text-white/70">Playing members</dt><dd className="m-0 font-bold tabular-nums text-white">{membership.playing}</dd>
            <dt className="text-white/70">Juniors</dt><dd className="m-0 font-bold tabular-nums text-white">{membership.juniors}</dd>
            <dt className="text-white/70">Coaches</dt><dd className="m-0 font-bold tabular-nums text-white">{membership.coaches}</dd>
            <dt className="text-white/70">Parents and guardians</dt><dd className="m-0 font-bold tabular-nums text-white">{membership.parents}</dd>
          </dl>
          <p className="mb-1.5 mt-4 text-xs font-semibold uppercase tracking-[0.08em] text-white/50">Junior age groups</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {membership.byAgeGroup.map((g) => <li key={g.ageGroup}><Chip tone="sky">{g.ageGroup}: {g.members}</Chip></li>)}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
