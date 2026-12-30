import type { FormEvent, ReactNode } from 'react';
import { Input } from '@/components/ui/Input';
import type { UserProfile } from '@/lib/types/user';

/** Presentation of the account details form. State, validation and the PATCH call stay in EditProfileForm. */
export function EditProfileView({
  profile, fullName, displayName, loading, onFullName, onDisplayName, onSubmit, onCancel,
}: {
  profile: Pick<UserProfile, 'email' | 'primary_sport'>;
  fullName: string; displayName: string; loading: boolean;
  onFullName?: (v: string) => void; onDisplayName?: (v: string) => void;
  onSubmit?: (e: FormEvent) => void; onCancel?: () => void;
}): ReactNode {
  return (
    <div className="p9a">
      <div className="p9a-head"><div><h1>Account</h1><p>Your name and how others see you</p></div></div>
      <form onSubmit={onSubmit} className="p9a-form" style={{ marginTop: 18 }}>
        <section className="p9a-group" aria-label="Profile details">
          <h2 className="p9a-group-h">Profile</h2>
          <div className="p9a-group-b">
            <Input label="Full name" required maxLength={100} value={fullName} onChange={(e) => onFullName?.(e.target.value)} />
            <Input label="Display name" required maxLength={40} value={displayName} onChange={(e) => onDisplayName?.(e.target.value)} />
          </div>
        </section>
        <section className="p9a-group" aria-label="Fixed details">
          <h2 className="p9a-group-h">Sign-in and sport</h2>
          <dl className="p9a-facts">
            <div className="p9a-fact"><dt>Email</dt><dd>{profile.email}</dd></div>
            <div className="p9a-fact"><dt>Sport</dt><dd style={{ textTransform: 'capitalize' }}>{profile.primary_sport}</dd></div>
          </dl>
        </section>
        <p className="p9a-help">Your email and sport can&apos;t be changed here.</p>
        <div className="p9a-actions">
          <button type="button" className="p9a-secondary" onClick={onCancel}>Cancel</button>
          <button type="submit" className="p9a-primary" disabled={loading}>{loading ? 'Saving…' : 'Save changes'}</button>
        </div>
      </form>
    </div>
  );
}
