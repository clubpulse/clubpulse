import type { ReactNode } from 'react';
import './p9b.css';
import '@/components/v8/v8.css';

export interface CoachingBrowseViewProps {
  chips: Array<{ href: string; label: string; active: boolean }>;
  hasClub: boolean;
  count: number;
  /** The existing CoachingCard elements, passed through untouched. */
  children: ReactNode;
}

/** Browse tab of the Sessions page: type filters, then the listing grid or a plain empty state. */
export function CoachingBrowseView({ chips, hasClub, count, children }: CoachingBrowseViewProps) {
  return (
    <div className="p9b wide" style={{ maxWidth: 'none', gap: 18 }}>
      <nav className="p9b-chips v8-tabs" aria-label="Session type">
        {chips.map((c) => (
          <a key={c.label} href={c.href} className="p9b-chip" aria-current={c.active ? 'true' : undefined}>{c.label}</a>
        ))}
      </nav>
      {count === 0 ? (
        <div className="p9b-plate" style={{ textAlign: 'center', padding: '36px 16px' }}>
          <p style={{ margin: 0, fontSize: 14 }}>
            {hasClub ? 'No coaching sessions available yet. Be the first to list one!' : 'Join a club to see coaching sessions.'}
          </p>
        </div>
      ) : (
        <div className="p9b-listings v8-listings">{children}</div>
      )}
    </div>
  );
}
