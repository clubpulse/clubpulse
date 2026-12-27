import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { ensureProfile, requireUser } from '@/lib/auth/server';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { DobPrompt } from '@/components/layout/DobPrompt';
import { GuardianConsentPrompt } from '@/components/layout/GuardianConsentPrompt';
import { AppRouteSkeleton } from '@/components/layout/AppRouteSkeleton';
import { guardianPromptFor } from '@/lib/community/guardian-consent';
import { redirect } from 'next/navigation';
import { needsOnboarding } from '@/lib/onboarding/server';

// The layout reads the session and the profile on every signed-in navigation. Without this Suspense boundary
// Next.js holds the previous page until that work finishes, and loading.tsx never appears.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AppRouteSkeleton chrome />}>
      <DashboardReady>{children}</DashboardReady>
    </Suspense>
  );
}

async function DashboardReady({ children }: { children: ReactNode }) {
  const user = await requireUser();
  // Same call requireUser made, so this is the cached answer, not another lookup
  const [{ needsDob }, needsSetup] = await Promise.all([ensureProfile(user), needsOnboarding(user.id)]);
  // New accounts answer the setup questions once. Fails open, so a missing column never locks anyone out.
  if (needsSetup) redirect('/onboarding');
  const metaEmail = (user.user_metadata as { guardian_email?: unknown } | null)?.guardian_email;
  const fallback = typeof metaEmail === 'string' ? metaEmail : '';
  let guardian: { show: boolean; email: string } = { show: false, email: '' };
  if (!needsDob) {
    try {
      guardian = await guardianPromptFor(user.id, fallback);
    } catch (e) {
      console.error('[auth] guardian prompt:', e instanceof Error ? e.message : e);
    }
  }
  return (
    <DashboardShell user={user}>
      {needsDob ? <DobPrompt /> : null}
      {guardian.show ? <GuardianConsentPrompt initialEmail={guardian.email} /> : null}
      {children}
    </DashboardShell>
  );
}
