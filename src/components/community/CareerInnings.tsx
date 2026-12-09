import type { CareerSeason } from '@/lib/community/player-card';

/** Career Innings: clubs played for and season by season figures from the Cricket CV. */
export function CareerInnings({ clubsPlayedFor, seasons }: { clubsPlayedFor: string; seasons: CareerSeason[] }) {
  if (!clubsPlayedFor && seasons.length === 0) return null;
  return (
    <section aria-labelledby="career-innings" style={{ marginTop: 16 }}>
      <h2 id="career-innings" style={{ fontSize: 18 }}>Career Innings</h2>
      {clubsPlayedFor && <p>Clubs played for: {clubsPlayedFor}</p>}
      {seasons.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead><tr style={{ textAlign: 'left', opacity: 0.7 }}><th>Season</th><th>Club</th><th>Mat</th><th>Runs</th><th>Wkts</th></tr></thead>
          <tbody>
            {seasons.map((s) => (
              <tr key={`${s.season}-${s.club}`}><td>{s.season}</td><td>{s.club}</td><td>{s.matches}</td><td>{s.runs}</td><td>{s.wickets}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
