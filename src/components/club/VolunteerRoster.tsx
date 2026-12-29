'use client';

import type { VolunteerWithHours } from '@/lib/types/volunteer-shifts';
import '@/components/phase09c/p9c.css';

interface Props {
  volunteers: VolunteerWithHours[];
}

export default function VolunteerRoster({ volunteers }: Props) {
  if (volunteers.length === 0) {
    return (
      <div className="p9c">
        <p className="p9c-plate p9c-note">No volunteers registered at this club yet.</p>
      </div>
    );
  }

  // Sort by total hours descending
  const sorted = [...volunteers].sort((a, b) => b.total_hours - a.total_hours);

  return (
    <section className="p9c">
      <h3 className="p9c-h2" style={{ margin: 0 }}>Volunteer leaderboard</h3>
      <div className="p9c-plate p9c-table-wrap" role="region" aria-label="Volunteer leaderboard table" tabIndex={0}>
        <table className="p9c-table">
          <thead>
            <tr>
              <th scope="col" className="num">#</th><th scope="col">Name</th>
              <th scope="col" className="num">Hours</th><th scope="col" className="num">Shifts</th>
              <th scope="col" className="num">Scores</th><th scope="col" className="num">No shows</th>
              <th scope="col">Last active</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((v, i) => (
              <tr key={v.user_id}>
                <td className="num">{i + 1}</td>
                <td className="name">{v.user_name}</td>
                <td className="num">{v.total_hours}h</td>
                <td className="num">{v.total_shifts}</td>
                <td className="num">{v.total_scores}</td>
                <td className={`num${v.no_show_count > 0 ? ' alert' : ''}`}>{v.no_show_count}</td>
                <td style={{ fontVariantNumeric: 'tabular-nums' }}>{v.last_shift_date ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
