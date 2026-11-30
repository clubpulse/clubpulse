import type { WelfareView as View } from '@/lib/club-dashboard/types';
import { PillarStrip } from '../PillarStrip';
import { Chip, EmptyNote, Kpi, KpiGrid, Panel, ProgressBar, TableWrap, Td, Th } from '../ui';

const STATUS_TONE = { open: 'red', monitoring: 'gold', closed: 'muted' } as const;

export function WelfareView({ view }: { view: View }) {
  const open = view.flags.filter((f) => f.status !== 'closed');
  return (
    <div className="flex flex-col gap-4">
      <PillarStrip />
      <KpiGrid>
        <Kpi label="Open flags" value={view.flags.filter((f) => f.status === 'open').length} hint="Need a first look" tone="gold" />
        <Kpi label="Being monitored" value={view.flags.filter((f) => f.status === 'monitoring').length} hint="Check back" tone="sky" />
        <Kpi label="Consents outstanding" value={view.outstanding.length} hint="Players with something missing" tone="muted" />
        <Kpi label="Filming declined" value={view.filmingConsent.declined} hint="Never filmed" tone="muted" />
      </KpiGrid>

      <Panel title="Wellness and injury flags" note={`${open.length} not closed`}>
        {view.flags.length === 0 ? <EmptyNote>No flags.</EmptyNote> : (
          <TableWrap>
            <thead><tr><Th>Ref</Th><Th>Player</Th><Th>Type</Th><Th>Status</Th><Th>Opened</Th><Th>Note</Th></tr></thead>
            <tbody>
              {view.flags.map((f) => (
                <tr key={f.ref}>
                  <Td><span className="font-mono text-xs text-white/60">{f.ref}</span></Td>
                  <Td><span className="font-bold">{f.playerLabel}</span> <span className="text-white/50">{f.ageGroup}</span></Td>
                  <Td>{f.kind === 'injury' ? 'Injury' : 'Wellbeing'}</Td>
                  <Td><Chip tone={STATUS_TONE[f.status]}>{f.status}</Chip></Td>
                  <Td>{f.opened}</Td>
                  <Td><span className="text-white/70">{f.note}</span></Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Consent and age verification" note="Progress across the club">
          <div className="flex flex-col gap-4">
            <ProgressBar done={view.ageVerification.done} total={view.ageVerification.total} label="Age verified" />
            <ProgressBar done={view.guardianConsent.done} total={view.guardianConsent.total} label="Guardian consent (juniors)" />
            <ProgressBar done={view.filmingConsent.granted} total={view.filmingConsent.total} label="Junior filming consent granted" />
            <p className="m-0 text-xs text-white/55">Filming consent: {view.filmingConsent.granted} granted, {view.filmingConsent.pending} pending, {view.filmingConsent.declined} declined.</p>
          </div>
        </Panel>
        <Panel title="Still outstanding" note="What is missing, by player">
          {view.outstanding.length === 0 ? <EmptyNote>Nothing outstanding.</EmptyNote> : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {view.outstanding.map((o) => (
                <li key={o.playerLabel} className="rounded-xl border border-white/10 bg-surface-2 px-3 py-2">
                  <p className="m-0 text-sm font-bold text-white">{o.playerLabel} <span className="font-normal text-white/50">{o.ageGroup}</span></p>
                  <p className="m-0 mt-1 flex flex-wrap gap-1.5">{o.missing.map((m) => <Chip key={m} tone="gold">{m}</Chip>)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title="Alert log" note="Newest first">
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {view.alertLog.map((a, i) => (
            <li key={`${a.when}-${i}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-xl border border-white/10 bg-surface-2 px-3 py-2 text-sm">
              <span className="tabular-nums text-white/50">{a.when}</span>
              <Chip tone={a.kind === 'age check failed' ? 'red' : a.kind === 'flag closed' ? 'muted' : 'sky'}>{a.kind}</Chip>
              <span className="text-white/85">{a.summary}</span>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
