import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { SignInForm } from '@/components/auth/SignInForm';
import { safeRedirect } from '@/lib/utils/redirect';

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; error?: string; detail?: string; confirmed?: string }>;
}) {
  const { redirectTo, error, detail, confirmed } = await searchParams;

  return (
    <AuthShell
      title="Sign in to your account"
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link href="/auth/sign-up" className="text-brand-gold hover:underline">Sign up</Link>
        </>
      }
    >
      {confirmed === '1' && !error && (
        <p className="mb-4 rounded-lg border border-emerald-900 bg-emerald-950/50 px-3 py-2 text-sm text-emerald-300">
          Your email is confirmed. Please sign in with your email and password to carry on.
        </p>
      )}
      {error === 'social-email-unverified' ? (
        <p className="mb-4 rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
          Google or Apple has not verified that email address, so we could not sign you in with it. Verify it with them, or use your email and password.
        </p>
      ) : error ? (
        <p className="mb-4 rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
          That link is invalid or has expired. Please sign in or request a new one.
          {detail && <span className="mt-1 block text-xs text-red-400/80">{detail}</span>}
        </p>
      ) : null}
      <SignInForm redirectTo={safeRedirect(redirectTo)} />
    </AuthShell>
  );
}
