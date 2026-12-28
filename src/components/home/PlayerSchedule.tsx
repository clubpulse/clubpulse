import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import { ListRow } from '@/components/app/blocks';
import './player-app.css';

type Fixture = { id?: string; opponent?: string | null; match_date?: string | null; start_time?: string | null; my_status?: string | null };
const day = (d: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(`${d}T12:00:00Z`));
const part = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'Europe/London' }).format(new Date(`${d}T12:00:00Z`));

/** Home > Schedule for a player: club nets and fixtures from the availability list, and the way to find a coach. */
export function PlayerSchedule({ fixtures }: { fixtures: Fixture[] }) {
  return (
    <section aria-label="Schedule" className="bc-stack">
      <div className="pa-two">
      <div className="bc-section pa-col">
      <h3 className="bc-section-head">Club nets and fixtures</h3>
      {fixtures.length === 0 ? (
        <div className="pa-state" data-kind="empty">
          <h3>No fixtures listed yet</h3>
          <p>Fixtures your club adds will appear here.</p>
        </div>
      ) : (
        <div className="pa-list">
          {fixtures.slice(0, 5).map((f, i) => {
            const going = f.my_status === 'available';
            return (
              <Link key={f.id ?? i} href="/availability" className="pa-row pa-fixture" data-next={i === 0 ? 'true' : 'false'} aria-label={`Fixture against ${f.opponent ?? 'TBC'}${f.match_date ? `, ${day(f.match_date)}` : ''}. ${going ? 'Going' : 'Confirm'}`}>
                <span className="pa-datetile" aria-hidden>
                  {f.match_date ? (<><small>{part(f.match_date, { weekday: 'short' })}</small><b>{part(f.match_date, { day: 'numeric' })}</b><small>{part(f.match_date, { month: 'short' })}</small></>) : <b>TBC</b>}
                </span>
                <span>
                  <span className="pa-title">Fixture · {f.opponent ?? 'TBC'}</span>
                  {f.match_date && <span className="pa-meta">{day(f.match_date)}{f.start_time ? ` · ${f.start_time.slice(0, 5)}` : ''}</span>}
                </span>
                <span className="pa-chip" data-state={going ? 'going' : 'confirm'}>{going ? 'Going' : 'Confirm'}</span>
                <span className="pa-go"><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>
              </Link>
            );
          })}
        </div>
      )}
      </div>
      <div className="bc-section pa-col">
      <h3 className="bc-section-head">Coaching</h3>
      <div className="bc-rows">
      <ListRow href="/community/partnerships?view=find&want=coach&role=coach" icon="user" color="#FBBF24" title="Book a session" sub="DBS-verified coaches · 1-to-1 and clip reviews" tag="Find" />
      </div>
      </div>
      </div>
    </section>
  );
}
