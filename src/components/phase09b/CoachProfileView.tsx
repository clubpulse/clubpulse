import type { ReactNode } from 'react';
import './p9b.css';

export interface CoachProfileViewProps {
  name: string;
  bio?: string | null;
  specialisations?: string[] | null;
  experienceYears?: number | null;
  avgRating?: number | null;
  totalRatings?: number | null;
  /** The existing booking component, passed through untouched. */
  children: ReactNode;
}

/** Coach profile. Only data the record already holds is shown. The DBS line is shown because the page only renders for a valid DBS record. */
export function CoachProfileView({ name, bio, specialisations, experienceYears, avgRating, totalRatings, children }: CoachProfileViewProps) {
  const specs = (specialisations ?? []).filter(Boolean);
  const rated = typeof totalRatings === 'number' && totalRatings > 0 && typeof avgRating === 'number';
  const years = typeof experienceYears === 'number' && experienceYears > 0 ? experienceYears : null;
  const hasFacts = rated || years !== null;
  return (
    <div className="p9b p9b-profile wide">
      <div className="p9b-head">
        <p className="p9b-verified">DBS verified</p>
        <h1>{name}</h1>
      </div>
      {hasFacts && (
        <dl className="p9b-facts">
          {rated && <div><dt>Rating</dt><dd>{(avgRating as number).toFixed(1)} / 5 <span style={{ fontSize: 12, fontWeight: 400, color: 'rgba(255,255,255,0.72)' }}>({totalRatings})</span></dd></div>}
          {years !== null && <div><dt>Experience</dt><dd>{years} {years === 1 ? 'year' : 'years'}</dd></div>}
        </dl>
      )}
      {bio ? <p className="p9b-bio">{bio}</p> : null}
      {specs.length > 0 && (
        <div className="p9b-tags" aria-label="Specialisations">
          {specs.map((s) => <span key={s} className="p9b-tag">{s}</span>)}
        </div>
      )}
      {children}
    </div>
  );
}
