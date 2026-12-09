// Native sign-in with Apple and Google. Each gives an identity token, which Supabase checks with the provider and
// exchanges for a session (supabase.auth.signInWithIdToken). A provider account whose verified email matches an
// existing SHIFTUP account is linked to it by Supabase rather than creating a second account.
//
// The provider never supplies a date of birth here, and none is read from it. A new account goes to the onboarding
// screen for roles and a date of birth, and an under-18 goes through the guardian confirmation, exactly as an email
// sign-up does (see hooks/useOnboarding.ts and app/onboarding.tsx).
//
// The native modules are loaded only when a button is pressed, so a build without the flag never touches them.

import { Platform } from 'react-native';
import { SOCIAL_LOGIN_ENABLED } from '../constants/features';
import { supabase } from './supabase';
import { visibleProviders as visibleProvidersFor } from './socialVisibility';

export type SocialResult = { error: string | null; cancelled?: boolean };

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/** Google needs its web client ID on both platforms (it is the audience Supabase checks) and an iOS client ID on iPhone. */
export const googleConfigured = (): boolean =>
  SOCIAL_LOGIN_ENABLED && !!GOOGLE_WEB_CLIENT_ID && (Platform.OS !== 'ios' || !!GOOGLE_IOS_CLIENT_ID);

/** Apple's own sign-in is iPhone and iPad only. */
export async function appleAvailable(): Promise<boolean> {
  if (!SOCIAL_LOGIN_ENABLED || Platform.OS !== 'ios') return false;
  try {
    const Apple = await import('expo-apple-authentication');
    return await Apple.isAvailableAsync();
  } catch {
    return false;
  }
}

/** Which buttons to show on this device. The rule that ties Google to Apple on iOS is in socialVisibility.ts. */
export function visibleProviders(input: { appleOk: boolean }): { apple: boolean; google: boolean } {
  return visibleProvidersFor({ platform: Platform.OS, appleOk: input.appleOk, googleReady: googleConfigured(), enabled: SOCIAL_LOGIN_ENABLED });
}

async function randomNonce(): Promise<{ raw: string; hashed: string }> {
  const Crypto = await import('expo-crypto');
  const raw = `${Crypto.randomUUID()}${Crypto.randomUUID()}`.replace(/-/g, '');
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw);
  return { raw, hashed };
}

export async function signInWithApple(): Promise<SocialResult> {
  try {
    const Apple = await import('expo-apple-authentication');
    // Apple wants the SHA-256 of the nonce in the request, and Supabase wants the original to check it against
    const { raw, hashed } = await randomNonce();
    const credential = await Apple.signInAsync({
      requestedScopes: [Apple.AppleAuthenticationScope.FULL_NAME, Apple.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
    if (!credential.identityToken) return { error: 'Apple did not return a sign-in token. Try again.' };
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'apple', token: credential.identityToken, nonce: raw });
    if (error) return { error: error.message };
    // Apple shares the name once, on the very first sign-in, so keep it. Only the name: never a date of birth.
    const given = credential.fullName?.givenName?.trim();
    const family = credential.fullName?.familyName?.trim();
    const name = [given, family].filter(Boolean).join(' ');
    if (name) await supabase.auth.updateUser({ data: { full_name: name } });
    return { error: null };
  } catch (e) {
    if ((e as { code?: string } | null)?.code === 'ERR_REQUEST_CANCELED') return { error: null, cancelled: true };
    return { error: 'Could not sign in with Apple. Try again.' };
  }
}

export async function signInWithGoogle(): Promise<SocialResult> {
  if (!googleConfigured()) return { error: 'Google sign-in is not set up yet.' };
  try {
    const { GoogleSignin, isErrorWithCode, statusCodes } = await import('@react-native-google-signin/google-signin');
    GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID });
    try {
      if (Platform.OS === 'android') await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      if (response.type !== 'success') return { error: null, cancelled: true };
      const idToken = response.data.idToken;
      if (!idToken) return { error: 'Google did not return a sign-in token. Try again.' };
      const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
      return { error: error?.message ?? null };
    } catch (e) {
      if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) return { error: null, cancelled: true };
      if (isErrorWithCode(e) && e.code === statusCodes.IN_PROGRESS) return { error: null, cancelled: true };
      throw e;
    }
  } catch {
    return { error: 'Could not sign in with Google. Try again.' };
  }
}
