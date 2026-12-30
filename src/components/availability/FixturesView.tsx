import Link from 'next/link';
import '@/components/phase08c/p8c.css';
import { AvailabilityCard } from '@/components/availability/AvailabilityCard';
import { XISelector } from '@/components/availability/XISelector';
import type { FixtureWithMyStatus } from '@/lib/types/availability';
import type { SelectionRow } from '@/lib/actions/xi-selection';

/** Presentation only: my fixtures and availability. The page keeps club lookup, data loading and the selector check. */
export function FixturesView({ noClub = false, clubName, fixtures, canSelect }: {
  noClub?: boolean; clubName?: string; fixtures: FixtureWithMyStatus[]; canSelect: boolean;
}) {
  if (noClub) {
    return (
      <div className="p8c">
        <header className="p8c-head"><h1>No club yet</h1><p>Ask your club admin to add you to SHIFTUP, then you will see your upcoming fixtures here.</p></header>
      </div>
    );
  }
  return (
    <div className="p8c">
      <header className="p8c-head">
        <h1>Availability</h1>
        <p>{clubName} · Next 4 weeks{canSelect && <> · <Link href="/team-selection">Select the XI</Link></>}</p>
      </header>
      {fixtures.length === 0 ? (
        <div className="p8c-plate">
          <p className="p8c-note">No upcoming fixtures scheduled yet. Your club admin can add fixtures from the admin panel.</p>
        </div>
      ) : (
        <div className="p8c-list">{fixtures.map((f) => <AvailabilityCard key={f.id} fixture={f} />)}</div>
      )}
    </div>
  );
}

/** Presentation only: the squad selection grid for club admins and coaches. */
export function SquadView({ rows }: { rows: SelectionRow[] }) {
  return (
    <div className="p8c" data-tone="coach">
      <header className="p8c-head">
        <h1>Select the XI</h1>
        <p>Tap players to pick your side. Available players come first. Players see the XI once you confirm it. <Link href="/availability">My availability</Link></p>
      </header>
      {rows.length === 0 ? (
        <div className="p8c-plate"><p className="p8c-note">No upcoming fixtures yet. Add fixtures to start picking sides.</p></div>
      ) : (
        <div className="p8c-list">{rows.map((r) => <XISelector key={r.id} row={r} />)}</div>
      )}
    </div>
  );
}
