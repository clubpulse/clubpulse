import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { SignUpForm } from '@/components/auth/SignUpForm';
import { parsePlanSlug } from '@/lib/payments/plans';
import { safeRedirect } from '@/lib/utils/redirect';

// Shared free sign-up, reached from the website ("Start free") and from the app login ("Create account").
// ?plan=<tier> carries a paid tier through sign-up and on to Square checkout.
export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ plan?: string; next?: string }> }) {
  const { plan, next } = await searchParams;
  // Only same-site paths are honoured, so a club invite link (/join/<token>) can return after sign-up.
  const dest = next ? safeRedirect(next) : undefined;
  const chosen = parsePlanSlug(plan);
  return (
    <AuthShell
      title="Create your account"
      subtitle={chosen ? `Free to create. Next: secure checkout for ${chosen.label}.` : 'Free to start. Upgrade any time.'}
      footer={
        <>
          Already have an account?{' '}
          <Link href={chosen ? `/checkout/start?plan=${plan}` : dest && dest !== '/dashboard' ? `/auth/sign-in?redirectTo=${encodeURIComponent(dest)}` : '/auth/sign-in'} className="text-brand-gold hover:underline">Sign in</Link>
        </>
      }
    >
      <SignUpForm plan={chosen ? plan : undefined} next={dest && dest !== '/dashboard' ? dest : undefined} />
    </AuthShell>
  );
}
