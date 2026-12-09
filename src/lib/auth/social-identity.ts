// Pure helpers about how a Supabase user signed up. No database, so the callback, the dashboard gate and the
// onboarding code can all share them.
//
// "Social" here means Google or Apple. A person who signed up with email and later signs in with Google has both
// identities (Supabase links them when the provider email is verified and matches), so they are not social-only:
// their sign-up already collected a date of birth in the normal form.

import type { User } from '@supabase/supabase-js';

export const SOCIAL_PROVIDERS = ['google', 'apple'] as const;
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

export function isSocialProvider(value: unknown): value is SocialProvider {
  return typeof value === 'string' && (SOCIAL_PROVIDERS as readonly string[]).includes(value);
}

/** Every provider on the account: from the identities, plus app_metadata for older sessions. */
export function providersOf(user: Pick<User, 'app_metadata' | 'identities'>): string[] {
  const meta = (user.app_metadata ?? {}) as { providers?: unknown; provider?: unknown };
  const fromMeta = Array.isArray(meta.providers) ? meta.providers : typeof meta.provider === 'string' ? [meta.provider] : [];
  const fromIdentities = (user.identities ?? []).map((i) => i.provider);
  return [...new Set([...fromMeta, ...fromIdentities].filter((p): p is string => typeof p === 'string'))];
}

/** Signed up with Google or Apple and has never had an email and password identity. */
export function isSocialOnly(user: Pick<User, 'app_metadata' | 'identities'>): boolean {
  const providers = providersOf(user);
  return providers.some(isSocialProvider) && !providers.includes('email');
}

/** Whether this sign-in was through Google or Apple (so a linked email account counts too). */
export function hasSocialIdentity(user: Pick<User, 'app_metadata' | 'identities'>): boolean {
  return providersOf(user).some(isSocialProvider);
}

/**
 * Supabase only links a provider sign-in to an existing account when the provider says the email is verified.
 * This is the same test, applied again here, so an unverified provider address is never trusted as an identity.
 * Apple sends email_verified as the string "true". A provider that sent no address at all has nothing to verify.
 */
export function providerEmailUnverified(user: Pick<User, 'identities'>): boolean {
  return (user.identities ?? []).some((identity) => {
    if (!isSocialProvider(identity.provider)) return false;
    const data = (identity.identity_data ?? {}) as { email?: unknown; email_verified?: unknown };
    if (typeof data.email !== 'string' || !data.email) return false;
    return !(data.email_verified === true || data.email_verified === 'true');
  });
}
