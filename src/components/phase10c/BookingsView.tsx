import { formatScores } from '@/lib/utils/format';
import './p10c.css';

export type BookingRow = {
  id: string;
  session_date: string;
  session_time?: string | null;
  status: string;
  scores_paid: number;
  player_rating?: number | null;
  listing?: { title?: string | null } | null;
};

/** My Bookings tab. Pure presentation: the coaching page passes the same rows it always did. */
export function BookingsView({ upcoming, past }: { upcoming: BookingRow[]; past: BookingRow[] }) {
  return (
    <div className="p10c">
      {upcoming.length === 0 && past.length === 0 && (
        <p className="p10c-note p10c-plate" style={{ textAlign: 'center' }}>
          You have no bookings yet. Browse sessions to get started.
        </p>
      )}

      {upcoming.length > 0 && (
        <section>
          <h2 className="p10c-h2">Upcoming</h2>
          <ul className="p10c-list">
            {upcoming.map((b) => (
              <li key={b.id} className="p10c-plate p10c-pad">
                <div className="p10c-row" style={{ ['--k' as string]: b.status === 'confirmed' ? '#C6FF1A' : '#fbbf24' }}>
                  <div>
                    <b>{b.listing?.title ?? 'Session'}</b>
                    <small>
                      {b.session_date}
                      {b.session_time ? ` at ${b.session_time}` : ''}
                      {b.scores_paid > 0 && ` · ${formatScores(b.scores_paid)} Scores paid`}
                    </small>
                  </div>
                  <span className="p10c-tag" data-kind={b.status === 'confirmed' ? 'lime' : 'warn'}>
                    {b.status === 'confirmed' ? 'Confirmed' : 'Awaiting confirmation'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="p10c-h2">Past Sessions</h2>
          <ul className="p10c-list">
            {past.map((b) => (
              <li key={b.id} className="p10c-plate p10c-pad">
                <div className="p10c-row" style={{ ['--k' as string]: b.status === 'completed' ? '#2DD4BF' : '#f87171' }}>
                  <div>
                    <b>{b.listing?.title ?? 'Session'}</b>
                    <small>{b.session_date}</small>
                  </div>
                  <span className="p10c-actions">
                    <span className="p10c-tag" data-kind={b.status === 'completed' ? 'ok' : 'err'}>
                      {b.status === 'completed' ? 'Completed' : 'Cancelled'}
                    </span>
                    {b.status === 'completed' && b.player_rating == null && (
                      <a href={`/coaching/rate/${b.id}`} className="p10c-btn sm primary">Rate</a>
                    )}
                    {b.player_rating != null && (
                      <b style={{ color: '#C6FF1A', fontVariantNumeric: 'tabular-nums' }}>{b.player_rating}/5</b>
                    )}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
