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
      title="Start free with SHIFTUP"
      subtitle="Film one net session. Get one clear fix."
      planLabel={chosen ? `${chosen.label.toUpperCase()} PLAN` : undefined}
      footer={
        <>
          Already have an account?{' '}
          <Link href={chosen ? `/checkout/start?plan=${plan}` : dest && dest !== '/dashboard' ? `/auth/sign-in?redirectTo=${encodeURIComponent(dest)}` : '/auth/sign-in'} >Sign in</Link>
        </>
      }
    >
      <SignUpForm plan={chosen ? plan : undefined} next={dest && dest !== '/dashboard' ? dest : undefined} />
    </AuthShell>
  );
}
