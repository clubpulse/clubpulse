import { ListRow } from '@/components/app/blocks';

type Fixture = { id?: string; opponent?: string | null; match_date?: string | null; start_time?: string | null; my_status?: string | null };
const day = (d: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/London' }).format(new Date(`${d}T12:00:00Z`));

/** Home > Schedule for a player: club nets and fixtures from the availability list, and the way to find a coach. */
export function PlayerSchedule({ fixtures }: { fixtures: Fixture[] }) {
  return (
    <section aria-label="Schedule" className="bc-stack">
      <div className="bc-section">
      <h3 className="bc-section-head">Club nets and fixtures</h3>
      <div className="bc-rows">
      {fixtures.length === 0 ? (
        <p style={{ margin: 0, fontSize: 14, color: 'rgba(255,255,255,.72)' }}>No fixtures listed yet.</p>
      ) : fixtures.slice(0, 5).map((f, i) => (
        <ListRow key={f.id ?? i} href="/availability" icon="cal" color="#2DD4BF"
          title={`Fixture · ${f.opponent ?? 'TBC'}`} sub={f.match_date ? `${day(f.match_date)}${f.start_time ? ` · ${f.start_time.slice(0, 5)}` : ''}` : undefined}
          tag={f.my_status === 'available' ? 'Going' : 'Confirm'} />
      ))}
      </div>
      </div>
      <div className="bc-section">
      <h3 className="bc-section-head">Coaching</h3>
      <div className="bc-rows">
      <ListRow href="/community/partnerships?view=find&want=coach&role=coach" icon="user" color="#FBBF24" title="Book a session" sub="DBS-verified coaches · 1-to-1 and clip reviews" tag="Find" />
      </div>
      </div>
    </section>
  );
}
