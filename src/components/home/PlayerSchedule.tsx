import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import './player-app.css';

type Fixture = { id?: string; opponent?: string | null; match_date?: string | null; start_time?: string | null; my_status?: string | null };
const day = (d: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(`${d}T12:00:00Z`));
const part = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'Europe/London' }).format(new Date(`${d}T12:00:00Z`));

/** Home > Schedule for a player: club nets and fixtures from the availability list, and the way to find a coach. */
export function PlayerSchedule({ fixtures }: { fixtures: Fixture[] }) {
  return (
    <section aria-label="Schedule" className="v8-today">
      <header className="v8-mast">
        <div className="v8-mast-copy">
          <p className="v8-eyebrow" data-tone="lime">Schedule</p>
          <h2 className="v8-h1">Nets and fixtures.</h2>
        </div>
      </header>
      <div className="v8-sched">
        <div>
          <div className="v8-section-head"><h3 className="v8-eyebrow">Club nets and fixtures</h3></div>
          {fixtures.length === 0 ? (
            <div className="pa-state" data-kind="empty">
              <h3>No fixtures listed yet</h3>
              <p>Fixtures your club adds will appear here.</p>
            </div>
          ) : (
            <ul className="v8-list">
              {fixtures.slice(0, 5).map((f, i) => {
                const going = f.my_status === 'available';
                return (
                  <li key={f.id ?? i}>
                    <Link href="/availability" className="v8-fix" data-next={i === 0 ? 'true' : 'false'} aria-label={`Fixture against ${f.opponent ?? 'TBC'}${f.match_date ? `, ${day(f.match_date)}` : ''}. ${going ? 'Going' : 'Confirm availability'}`}>
                      <span className="v8-fix-date" aria-hidden>
                        {f.match_date ? (<><small>{part(f.match_date, { weekday: 'short' })}</small><b className="v8-num">{part(f.match_date, { day: 'numeric' })}</b><small>{part(f.match_date, { month: 'short' })}</small></>) : <b className="v8-num">TBC</b>}
                      </span>
                      <span>
                        <strong>Fixture · {f.opponent ?? 'TBC'}</strong>
                        {f.match_date && <small>{day(f.match_date)}{f.start_time ? ` · ${f.start_time.slice(0, 5)}` : ''}</small>}
                      </span>
                      <span className="v8-status" data-state={going ? 'going' : 'confirm'}>{going ? 'Going' : 'Confirm'}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div>
          <div className="v8-section-head"><h3 className="v8-eyebrow">Coaching</h3></div>
          <ul className="v8-list">
            <li><Link href="/community/partnerships?view=find&want=coach&role=coach" className="v8-row">
              <span className="v8-row-ico" style={{ color: '#FBBF24' }}><AppIcon name="user" size={20} stroke={1.9} /></span>
              <span><strong>Book a session</strong><small>DBS-verified coaches · 1-to-1 and clip reviews</small></span>
              <span className="v8-status" data-state="info">Find</span>
            </Link></li>
          </ul>
        </div>
      </div>
    </section>
  );
}
