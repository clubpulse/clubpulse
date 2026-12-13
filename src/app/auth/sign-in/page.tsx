import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { SignInForm } from '@/components/auth/SignInForm';
import { safeRedirect } from '@/lib/utils/redirect';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to your SHIFTUP account to pick up where you left off.',
  robots: { index: false, follow: false },
};


export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; error?: string; detail?: string; confirmed?: string }>;
}) {
  const { redirectTo, error, detail, confirmed } = await searchParams;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link href="/auth/sign-up" >Sign up</Link>
        </>
      }
    >
      {confirmed === '1' && !error && (
        <p className="mb-4 rounded-lg border border-emerald-900 bg-emerald-950/50 px-3 py-2 text-sm text-emerald-300">
          Your email is confirmed. Please sign in with your email and password to carry on.
        </p>
      )}
      {error && (
        <p className="mb-4 rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
          That link is invalid or has expired. Please sign in or request a new one.
          {detail && <span className="mt-1 block text-xs text-red-400/80">{detail}</span>}
        </p>
      )}
      <SignInForm redirectTo={safeRedirect(redirectTo)} />
    </AuthShell>
  );
}
