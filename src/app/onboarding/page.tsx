import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { getOnboardingState } from '@/lib/onboarding/server';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';

export const metadata = { title: 'Set up SHIFTUP', robots: { index: false } };

// The same page runs on the website and inside the phone app's web view, so setup is one flow. New accounts are taken
// here after sign-in; anyone can open it again from Profile with ?edit=1.
export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const user = await requireUser();
  const { edit } = await searchParams;
  const state = await getOnboardingState(user.id);
  if (state.completed && edit !== '1') redirect('/dashboard');
  return <OnboardingFlow initial={state} edit={edit === '1'} />;
}
