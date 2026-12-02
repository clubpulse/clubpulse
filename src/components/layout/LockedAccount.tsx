import { SHIFTUP_SAFEGUARDING, type LockState } from '@/lib/account/lock';

/** Shown in place of the page while an under-18 account waits for a parent, or after consent is withdrawn. */
export function LockedAccount({ state }: { state: LockState }) {
  return (
    <section style={{ maxWidth: 560, margin: '0 auto', padding: '32px 16px', display: 'grid', gap: 12 }} aria-live="polite">
      <h1 style={{ margin: 0, fontSize: 24 }}>Your account is locked for now</h1>
      <p style={{ margin: 0 }}>{state.message}</p>
      <p style={{ margin: 0, opacity: 0.8, fontSize: 14 }}>
        If you are not linked to a club, {SHIFTUP_SAFEGUARDING.organisation} looks after your safeguarding: {SHIFTUP_SAFEGUARDING.lead} (lead) and {SHIFTUP_SAFEGUARDING.deputy} (deputy).
      </p>
      <p style={{ margin: 0, opacity: 0.8, fontSize: 14 }}>If a child is in immediate danger, call 999.</p>
    </section>
  );
}
