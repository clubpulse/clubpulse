import './cv-v8.css';
import type { FullCricketCV } from '@/lib/types/cricket-cv';
import { APP_URL } from '@/lib/share-urls';
import { BATTING_STYLE_LABELS, BOWLING_STYLE_LABELS, PRIMARY_ROLE_LABELS } from '@/lib/types/cricket-cv';
import { Glyph } from '@/components/icons/Glyph';
import '@/components/phase09c/p9c.css';

interface Props {
  cv: FullCricketCV;
  isPreview?: boolean;
}

const RARITY_COLOURS: Record<string, string> = {
  common: '#9ca3af',
  uncommon: '#4ade80',
  rare: '#C6FF1A',
  epic: '#a78bfa',
  legendary: '#fbbf24',
};

function initials(name: string | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CP';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/**
 * Presentation only. Every figure comes from the player's own CV record; nothing is derived beyond
 * the career totals that were already summed from season rows. Visibility toggles are unchanged.
 */
export function CricketCVCard({ cv, isPreview = false }: Props) {
  const { profile, seasonStats, badges, qualifications, currentClub } = cv;

  const totalMatches = seasonStats.reduce((s, r) => s + (r.matches_played ?? 0), 0);
  const totalRuns = seasonStats.reduce((s, r) => s + (r.runs_scored ?? 0), 0);
  const totalWickets = seasonStats.reduce((s, r) => s + (r.wickets_taken ?? 0), 0);
  const name = profile.display_name ?? 'Cricket Player';

  const profileRows: { label: string; value: string }[] = [];
  if (profile.batting_style) profileRows.push({ label: 'Batting', value: BATTING_STYLE_LABELS[profile.batting_style] });
  if (profile.bowling_style && profile.bowling_style !== 'does_not_bowl') profileRows.push({ label: 'Bowling', value: BOWLING_STYLE_LABELS[profile.bowling_style] });
  if (profile.highest_level) profileRows.push({ label: 'Level', value: profile.highest_level });
  if (profile.years_playing) profileRows.push({ label: 'Experience', value: `${profile.years_playing} yr${profile.years_playing !== 1 ? 's' : ''}` });

  return (
    <article className="p9c-cv">
      <div className="p9c-cv-id">
        <div className="p9c-cv-photo" aria-hidden={profile.avatar_url ? undefined : true}>
          {profile.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.avatar_url} alt={name} />
          ) : (
            initials(profile.display_name)
          )}
        </div>
        <div style={{ minWidth: 0 }}>
          <h1 className="p9c-cv-name">{name}</h1>
          {profile.tagline && <p className="p9c-cv-tag">{profile.tagline}</p>}
          {(profile.primary_role || currentClub) && (
            <ul className="p9c-cv-meta">
              {profile.primary_role && <li className="role">{PRIMARY_ROLE_LABELS[profile.primary_role]}</li>}
              {currentClub && <li>{currentClub}</li>}
            </ul>
          )}
        </div>
      </div>

      {profileRows.length > 0 && (
        <dl className="p9c-cv-profile">
          {profileRows.map((r) => (
            <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>
          ))}
        </dl>
      )}

      <div className="p9c-cv-body">
        <div className="p9c-cv-main">
        {profile.personal_statement && (
          <section className="p9c-cv-sec">
            <h2>About</h2>
            <p>{profile.personal_statement}</p>
          </section>
        )}

        {totalMatches > 0 && (
          <section className="p9c-cv-sec">
            <h2>Career at a glance</h2>
            <div className="p9c-cv-figures">
              <div className="p9c-cv-figure"><b>{totalMatches}</b><span>Matches</span></div>
              <div className="p9c-cv-figure"><b>{totalRuns}</b><span>Runs</span></div>
              <div className="p9c-cv-figure"><b>{totalWickets}</b><span>Wickets</span></div>
            </div>
          </section>
        )}

        {seasonStats.length > 0 && (
          <section className="p9c-cv-sec">
            <h2>Season statistics</h2>
            <div className="p9c-table-wrap" role="region" aria-label="Season statistics table" tabIndex={0}>
              <table className="p9c-table">
                <thead>
                  <tr>
                    <th scope="col">Season</th><th scope="col">Club</th>
                    {['M', 'Runs', 'HS', 'Avg', 'Wkts', 'BB'].map((h) => <th key={h} scope="col" className="num">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {seasonStats.map((s) => (
                    <tr key={s.id}>
                      <td className="name">{s.season}</td>
                      <td>{s.club_name}</td>
                      <td className="num">{s.matches_played}</td>
                      <td className="num">{s.runs_scored}</td>
                      <td className="num">{s.highest_score ?? '—'}</td>
                      <td className="num">{s.batting_average ?? '—'}</td>
                      <td className="num">{s.wickets_taken}</td>
                      <td className="num">{s.best_bowling ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        </div>
        <div className="p9c-cv-side">
        {profile.clubs_played_for && (
          <section className="p9c-cv-sec">
            <h2>Clubs played for</h2>
            <p>{profile.clubs_played_for}</p>
          </section>
        )}

        {profile.show_badges && badges && badges.length > 0 && (
          <section className="p9c-cv-sec">
            <h2>Achievements</h2>
            <ul className="p9c-cv-badges">
              {badges.map((b, i) => (
                <li key={i} style={{ ['--k' as string]: RARITY_COLOURS[b.rarity] ?? '#6b7280' }}>
                  <Glyph e={b.emoji} />
                  <span>{b.name}</span>
                  <small>{b.rarity}</small>
                </li>
              ))}
            </ul>
          </section>
        )}

        {profile.show_qualifications && qualifications && qualifications.length > 0 && (
          <section className="p9c-cv-sec">
            <h2>Qualifications</h2>
            <ul className="p9c-cv-quals">
              {qualifications.map((q, i) => (
                <li key={i}>
                  <span><b>{q.name}</b><small>{q.category}</small></span>
                  <span className="right">
                    {new Date(q.completed_date).getFullYear()}
                    {q.is_verified && <span className="p9c-tag" data-k="ok">Verified</span>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
        </div>
      </div>

      {!isPreview && (
        <div className="p9c-cv-foot">
          <span>
            Built with{' '}
            <a href={APP_URL} target="_blank" rel="noopener noreferrer">SHIFTUP</a>
          </span>
        </div>
      )}
    </article>
  );
}
