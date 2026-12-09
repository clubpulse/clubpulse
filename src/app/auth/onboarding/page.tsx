import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { OnboardingForm } from '@/components/auth/OnboardingForm';
import { getCurrentUser } from '@/lib/auth/server';
import { ensureProfileAndRoles } from '@/lib/auth/onboarding';
import { needsSocialOnboarding } from '@/lib/auth/social';
import { VOLUNTEERS_ENABLED } from '@/lib/nav/menu';
import { safeRedirect } from '@/lib/utils/redirect';

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = safeRedirect(next);
  const user = await getCurrentUser();
  if (!user) redirect('/auth/sign-in');

  // Make sure the profile exists, then skip this page for anyone who has already finished it
  try { await ensureProfileAndRoles(user); } catch (e) { console.error('[auth/onboarding]', e instanceof Error ? e.message : e); }
  let needed = true;
  try { needed = await needsSocialOnboarding(user.id); } catch { /* ask again rather than skip */ }
  if (!needed) redirect(target);

  const meta = (user.user_metadata ?? {}) as { full_name?: unknown; name?: unknown };
  const name = typeof meta.full_name === 'string' ? meta.full_name : typeof meta.name === 'string' ? meta.name : '';

  return (
    <AuthShell title="One more step" subtitle={name ? `Welcome, ${name.split(' ')[0]}. Tell us how you will use SHIFTUP.` : 'Tell us how you will use SHIFTUP.'}>
      <OnboardingForm redirectTo={target} volunteersEnabled={VOLUNTEERS_ENABLED} />
    </AuthShell>
  );
}
