import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';

export const metadata: Metadata = {
  title: 'Check your email',
  description: 'We have sent you a confirmation link to activate your SHIFTUP account.',
  robots: { index: false, follow: false },
};


export default async function EmailSentPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;

  return (
    <AuthShell
      title="Check your email"
      footer={<Link href="/auth/sign-in">Back to sign in</Link>}
    >
      <p className="text-sm text-white/85">
        We&apos;ve sent a confirmation link{email ? <> to <span className="font-medium text-white">{email}</span></> : ''}.
        Click it to activate your account and finish setting up.
      </p>
      <p className="mt-3 text-xs text-white/75">
        Nothing there? Check your spam folder, or sign up again with the same email to get a fresh link.
      </p>
    </AuthShell>
  );
}
