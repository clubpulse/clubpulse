import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/AuthShell';
import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm';

export const metadata: Metadata = {
  title: 'Reset password',
  description: 'Reset your SHIFTUP password with a link sent to your email.',
  robots: { index: false, follow: false },
};


export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  const updating = mode === 'update';

  return (
    <AuthShell
      title={updating ? 'Choose a new password' : 'Reset your password'}
      subtitle={updating ? undefined : "Enter your email and we'll send you a reset link"}
      footer={<Link href="/auth/sign-in">Back to sign in</Link>}
    >
      <ResetPasswordForm mode={updating ? 'update' : 'request'} />
    </AuthShell>
  );
}
