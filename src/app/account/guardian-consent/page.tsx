import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import '@/components/phase09a/p9a.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Confirm a SHIFTUP account',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const COPY = {
  invalid: 'This confirmation link is not valid.',
  used: 'This confirmation link has already been used or has expired.',
  unavailable: 'Guardian confirmation is not available yet. Please try again in a moment.',
} as const;

type Code = keyof typeof COPY;

/**
 * Public page from the guardian email. Rendering it confirms nothing: the parent has to press the button,
 * which POSTs the token. The token stays in the form body, not in a request that a scanner issues on its own.
 */
export default async function GuardianConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; done?: string; error?: string }>;
}) {
  const { token = '', done, error } = await searchParams;
  const code: Code | null = error && error in COPY ? error as Code : null;
  const validToken = /^[a-f0-9]{64}$/.test(token);

  let body: ReactNode;
  if (done === '1') {
    body = (
      <>
        <h1>Account confirmed</h1>
        <p>Thank you. You can close this page.</p>
      </>
    );
  } else if (!validToken || code === 'invalid' || code === 'used') {
    body = (
      <>
        <h1>Confirmation link</h1>
        <p role="alert">{COPY[code === 'used' ? 'used' : 'invalid']}</p>
      </>
    );
  } else {
    body = (
      <>
        <h1>Confirm a SHIFTUP account</h1>
        <p>
          Someone under 13 has asked you to confirm their account. Opening this page does not confirm it.
          Press the button only if you are their parent or guardian and you agree.
        </p>
        {code === 'unavailable' ? <p role="alert">{COPY.unavailable}</p> : null}
        <form action="/api/account/guardian-consent" method="post">
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="p9a-primary">
            Confirm this account
          </button>
        </form>
      </>
    );
  }

  return (
    <main className="p9a p9a-gate">
      <section className="p9a-gate-card" aria-label="Guardian confirmation">{body}</section>
    </main>
  );
}
