import { formatDay, BOOKINGS_HREF, type Loaded, type ScheduleItem } from '@/lib/home/player-home';
import { ActionLink, EmptyState, ErrorState, Panel, SectionHeading, StatList, StatRow, StatusLabel } from '@/components/app/kit';

/**
 * Home > Schedule for a player: verified coaching bookings first, and fixtures only when the fixtures feature is open.
 * Nothing else is listed because nothing else is scheduled anywhere the app can read. A failed read says so.
 */
export function PlayerSchedule({ schedule }: { schedule: Loaded<ScheduleItem[]> }) {
  return (
    <section aria-label="Schedule" className="bc-stack">
      <Panel label="Upcoming sessions">
        <SectionHeading level={3} note="Soonest first">Upcoming sessions</SectionHeading>
        {schedule.state === 'error' ? (
          <ErrorState title="We could not load your sessions" action={<ActionLink href="/dashboard?seg=schedule" variant="secondary">Try again</ActionLink>}>Your bookings are safe. This is a problem loading them just now.</ErrorState>
        ) : schedule.state !== 'ok' ? (
          <EmptyState title="Nothing booked yet" action={<ActionLink href="/coaching">Find a coach</ActionLink>}>Coaching sessions you book will appear here, with the date and whether your coach has confirmed.</EmptyState>
        ) : (
          <StatList>
            {schedule.data.map((s) => <StatRow key={s.key} href={s.href} label={s.title} sub={`${formatDay(s.date)}${s.time ? ` at ${s.time}` : ''}`} value={s.status ? <StatusLabel tone={s.status.tone}>{s.status.label}</StatusLabel> : undefined} />)}
          </StatList>
        )}
      </Panel>
      <ActionLink href={BOOKINGS_HREF} variant="secondary">All bookings</ActionLink>
    </section>
  );
}
