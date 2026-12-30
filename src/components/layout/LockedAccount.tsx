import { SHIFTUP_SAFEGUARDING, type LockState } from '@/lib/account/lock';
import { DobPrompt } from '@/components/layout/DobPrompt';
import { GuardianConsentPrompt } from '@/components/layout/GuardianConsentPrompt';
import { SupportSignposts } from '@/components/support/SupportSignposts';

/** Shown in place of the page while an account is locked: missing date of birth, waiting for a parent, or consent withdrawn. */
export function LockedAccount({ state, guardianEmail = '' }: { state: LockState; guardianEmail?: string }) {
  return (
    <section style={{ maxWidth: 560, margin: '0 auto', padding: '32px 16px', display: 'grid', gap: 12 }} aria-live="polite">
      <h1 style={{ margin: 0, fontSize: 24 }}>{state.reason === 'needs_dob' ? 'Add your date of birth' : 'Your account is locked for now'}</h1>
      <p style={{ margin: 0 }}>{state.message}</p>
      {state.reason === 'needs_dob' ? <DobPrompt /> : null}
      {state.reason === 'needs_parent' ? <GuardianConsentPrompt initialEmail={guardianEmail} /> : null}
      {state.reason !== 'needs_dob' ? (
        <p style={{ margin: 0, opacity: 0.8, fontSize: 14 }}>
          If you are not linked to a club, {SHIFTUP_SAFEGUARDING.organisation} looks after your safeguarding: {SHIFTUP_SAFEGUARDING.lead} (lead) and {SHIFTUP_SAFEGUARDING.deputy} (deputy).
        </p>
      ) : null}
      <p style={{ margin: 0, opacity: 0.8, fontSize: 14 }}>If a child is in immediate danger, call 999.</p>
      {/* Essential support stays available while the account is locked: no consent, no private record. */}
      <h2 style={{ margin: '8px 0 0', fontSize: 18 }}>Someone to talk to</h2>
      <SupportSignposts headingLevel={3} />
    </section>
  );
}
