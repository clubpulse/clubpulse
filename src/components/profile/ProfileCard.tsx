import Link from 'next/link';
import { formatScores } from '@/lib/utils/format';
import type { ScoresWallet } from '@/lib/types/scores';
import type { UserProfile } from '@/lib/types/user';
import '@/components/phase09c/p9c.css';

function initials(name: string): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Presentation only: identity plate with the same three figures as before. */
export function ProfileCard({
  profile,
  wallet,
  roles,
}: {
  profile: UserProfile;
  wallet: ScoresWallet | null;
  roles: string[];
}) {
  return (
    <section className="p9c" data-tone="player">
      <div className="p9c-plate p9c-id" style={{ borderTop: '3px solid #C6FF1A' }}>
        <div className="photo" aria-hidden="true">{initials(profile.full_name)}</div>
        <div style={{ minWidth: 0 }}>
          <h1>{profile.full_name}</h1>
          <p>{profile.email}</p>
          {(roles.length > 0 || !profile.is_active) && (
            <div className="tags">
              {roles.map((role) => (
                <span key={role} className="p9c-tag" data-k="neutral">{role.replace(/_/g, ' ')}</span>
              ))}
              {!profile.is_active && <span className="p9c-tag" data-k="bad">inactive</span>}
            </div>
          )}
        </div>
        <Link href="/profile/edit" className="p9c-btn">Edit</Link>
      </div>

      <div className="p9c-figures">
        <div className="p9c-figure" style={{ ['--k' as string]: '#C6FF1A' }}>
          <span>Lifetime earned</span>
          <b>{formatScores(wallet?.lifetime_earned ?? 0)}</b>
        </div>
        <div className="p9c-figure">
          <span>Sport</span>
          <b style={{ textTransform: 'capitalize' }}>{profile.primary_sport}</b>
        </div>
        <div className="p9c-figure">
          <span>Display name</span>
          <b style={{ fontSize: 'clamp(20px, 4vw, 28px)' }}>{profile.display_name}</b>
        </div>
      </div>
    </section>
  );
}
