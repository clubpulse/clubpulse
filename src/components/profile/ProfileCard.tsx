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
    <section className="p9c v8-profile" data-tone="player">
      <header className="v8-mast">
        <div className="v8-mast-copy">
          <p className="v8-eyebrow">Player profile</p>
          <h1 className="v8-h1">{profile.full_name}</h1>
          <p className="v8-thought">{profile.email}</p>
          <p className="v8-lede">Spendable Scores stay in one wallet. 100 Scores = £1.</p>
        </div>
        <Link href="/profile/edit" className="v8-btn" data-variant="ghost">Edit</Link>
      </header>

      <div className="p9c-plate p9c-id">
        <div className="photo" aria-hidden="true">{initials(profile.full_name)}</div>
        <div style={{ minWidth: 0 }}>
          <p className="v8-eyebrow">Display name</p>
          <h2>{profile.display_name || profile.full_name}</h2>
          {(roles.length > 0 || !profile.is_active) && (
            <div className="tags">
              {roles.map((role) => (
                <span key={role} className="p9c-tag" data-k="neutral">{role.replace(/_/g, ' ')}</span>
              ))}
              {!profile.is_active && <span className="p9c-tag" data-k="bad">inactive</span>}
            </div>
          )}
        </div>
      </div>

      <div className="p9c-figures">
        <div className="p9c-figure">
          <span>Lifetime earned</span>
          <b>{formatScores(wallet?.lifetime_earned ?? 0)}</b>
        </div>
        <div className="p9c-figure">
          <span>Sport</span>
          <b style={{ textTransform: 'capitalize' }}>{profile.primary_sport}</b>
        </div>
        <div className="p9c-figure">
          <span>Account</span>
          <b>{profile.is_active ? 'Active' : 'Inactive'}</b>
        </div>
      </div>

      <nav className="v8-profile-links" aria-label="Account">
        <Link href="/cricket-cv" className="v8-row">
          <span><strong>Cricket CV</strong><small>Your sporting portfolio</small></span>
        </Link>
        <Link href="/launch-scores" className="v8-row">
          <span><strong>Scores wallet</strong><small>Balance, earning and 100 Scores = £1</small></span>
        </Link>
        <Link href="/marketplace" className="v8-row">
          <span><strong>Rewards</strong><small>Offers, cashback and gift cards</small></span>
        </Link>
        <Link href="/profile/edit" className="v8-row">
          <span><strong>Account details</strong><small>Name and how others see you</small></span>
        </Link>
      </nav>
    </section>
  );
}
