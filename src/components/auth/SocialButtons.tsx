'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { socialLoginEnabled } from '@/lib/flags';
import type { SocialProvider } from '@/lib/auth/social-identity';

// Official marks: the four-colour Google "G" and the Apple logo, on the white buttons both brands allow on a dark
// background. The labels follow their guidelines ("Continue with ..."). The new Apple button and the sign-up buttons are
// hidden unless NEXT_PUBLIC_SOCIAL_LOGIN=true. The Google button on the sign-in page is always shown, because people
// already sign in with it and must not be locked out while the flag is off.

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

function AppleMark() {
  return (
    <svg width="16" height="18" viewBox="0 0 814 1000" aria-hidden="true" focusable="false">
      <path fill="#000" d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z" />
    </svg>
  );
}

const BUTTON =
  'flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-white/10 bg-white text-sm font-medium ' +
  'text-[#1F1F1F] transition hover:bg-[#EAF2FF] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#EFC84A] ' +
  'focus-visible:ring-offset-2 focus-visible:ring-offset-[#04091A] disabled:cursor-not-allowed disabled:opacity-60';

/**
 * "Continue with Google" and "Continue with Apple". Both go through Supabase to /auth/callback, which sends a new
 * account to onboarding for roles and a date of birth before the dashboard. The same two buttons serve sign-in and
 * sign-up: the provider does not tell the two apart, and a first sign-in creates the account.
 */
export function SocialButtons({ redirectTo = '/dashboard', mode }: { redirectTo?: string; mode: 'sign-in' | 'sign-up' }) {
  const [busy, setBusy] = useState<SocialProvider | null>(null);
  const flag = socialLoginEnabled();
  const showApple = flag;
  const showGoogle = flag || mode === 'sign-in';
  if (!showApple && !showGoogle) return null;

  async function start(provider: SocialProvider) {
    setBusy(provider);
    const { error } = await createClient().auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`,
        ...(provider === 'google' ? { queryParams: { prompt: 'select_account' } } : {}),
      },
    });
    // On success the browser is already leaving for the provider
    if (error) {
      setBusy(null);
      toast.error(error.message);
    }
  }

  return (
    <div>
      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-xs uppercase tracking-wide text-white/40">or</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>
      <div className="space-y-3" style={{ fontFamily: 'inherit' }}>
        {showGoogle && (
          <button type="button" className={BUTTON} style={{ fontFamily: 'inherit' }} onClick={() => start('google')} disabled={busy !== null}>
            <GoogleMark />
            <span>{busy === 'google' ? 'Opening Google...' : 'Continue with Google'}</span>
          </button>
        )}
        {showApple && (
          <button type="button" className={BUTTON} style={{ fontFamily: 'inherit' }} onClick={() => start('apple')} disabled={busy !== null}>
            <AppleMark />
            <span>{busy === 'apple' ? 'Opening Apple...' : 'Continue with Apple'}</span>
          </button>
        )}
      </div>
      {mode === 'sign-up' && flag && (
        <p className="mt-3 text-center text-xs text-white/40">
          New accounts add a role and date of birth next. Under 18s need a parent or guardian to confirm.
        </p>
      )}
    </div>
  );
}
