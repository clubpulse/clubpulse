// What happens after a first Google or Apple sign-in.
//
// A provider never gives us a date of birth we may use, so a new social account has a profile and the default
// player role from the database trigger, and no date of birth. Until the person has been through onboarding
// (their roles, their date of birth, and a parent or guardian email when they are under 18) the dashboard
// sends them there. The date of birth is written last, so an account that stops half way is still sent back.
//
// Under-18s then follow the same path as an email sign-up: a guardian email is required here and the same
// requestGuardianConsent sends the link, and the same account lock holds them until it is confirmed.

import type { User } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { ensureProfileAndRoles, SELF_SERVE_ROLES } from '@/lib/auth/onboarding';
import { ageOn, isPlausibleDob } from '@/lib/community/age';
import { requestGuardianConsent } from '@/lib/community/guardian-consent';
import { xiCreateUser } from '@/lib/xi/client';

type Role = (typeof SELF_SERVE_ROLES)[number];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type SocialOnboardingResult =
  | { success: true; guardianEmailSent: boolean }
  | { success: false; error: string };

/** Onboarding is needed while there is no date of birth on the profile. Written last, so it also means "not finished". */
export async function needsSocialOnboarding(userId: string): Promise<boolean> {
  const { data, error } = await createAdminClient().from('profiles').select('date_of_birth').eq('id', userId).maybeSingle();
  if (error) throw new Error(error.message);
  return !data?.date_of_birth;
}

export function parseRoles(value: unknown): Role[] {
  const list = Array.isArray(value) ? value : [];
  return [...new Set(list.filter((r): r is Role => (SELF_SERVE_ROLES as readonly unknown[]).includes(r)))];
}

/**
 * Saves the roles and date of birth a new social account has just typed in. The date is confirmed by the person,
 * never taken from the provider, and is only written when none is on file (the same rule as saveDateOfBirthFor).
 * Order matters for a failure half way: add the chosen roles, then remove the unchosen default, and write the
 * date last, so nobody is left without a role and nobody skips the date.
 */
export async function completeSocialOnboarding(
  user: User,
  input: { roles: unknown; dateOfBirth: unknown; guardianEmail?: unknown },
): Promise<SocialOnboardingResult> {
  const roles = parseRoles(input.roles);
  if (roles.length === 0) return { success: false, error: 'Choose at least one role.' };
  if (!isPlausibleDob(input.dateOfBirth)) return { success: false, error: 'Enter your date of birth as a real date.' };
  const dob = input.dateOfBirth;
  const under18 = (ageOn(dob) ?? 99) < 18;
  const guardian = typeof input.guardianEmail === 'string' ? input.guardianEmail.trim().toLowerCase() : '';
  if (under18) {
    if (!EMAIL.test(guardian)) return { success: false, error: 'Under 18s need a parent or guardian email address.' };
    // A child cannot confirm their own account.
    if (guardian === (user.email ?? '').trim().toLowerCase()) {
      return { success: false, error: 'Enter your parent or guardian’s email address, not your own.' };
    }
  }

  const admin = createAdminClient();
  try {
    await ensureProfileAndRoles(user);
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : 'Could not set up your profile.' };
  }

  const { data: profile } = await admin.from('profiles').select('date_of_birth, full_name, xi_user_id').eq('id', user.id).maybeSingle();
  if (profile?.date_of_birth) return { success: false, error: 'Your account is already set up.' };

  const { data: existingRows } = await admin.from('user_roles').select('role').eq('user_id', user.id);
  const existing = ((existingRows ?? []) as Array<{ role: string }>).map((r) => r.role);
  const toAdd = roles.filter((r) => !existing.includes(r));
  if (toAdd.length > 0) {
    const { error } = await admin.from('user_roles').insert(toAdd.map((role) => ({ user_id: user.id, role, is_primary: false })));
    if (error) return { success: false, error: 'Could not save your roles.' };
  }
  // Only the self-serve roles the person did not pick are removed: a role added some other way is left alone.
  const toRemove = existing.filter((r) => (SELF_SERVE_ROLES as readonly string[]).includes(r) && !roles.includes(r as Role));
  if (toRemove.length > 0) {
    const { error } = await admin.from('user_roles').delete().eq('user_id', user.id).in('role', toRemove);
    if (error) return { success: false, error: 'Could not save your roles.' };
  }
  await admin.from('user_roles').update({ is_primary: false }).eq('user_id', user.id);
  await admin.from('user_roles').update({ is_primary: true }).eq('user_id', user.id).eq('role', roles[0]);

  // The Rewards account is for players, and is silent: sign-up must succeed without it.
  if (roles.includes('player') && !profile?.xi_user_id) {
    try {
      const name = profile?.full_name || user.email?.split('@')[0] || 'Athlete';
      const xi = await xiCreateUser({ clubpulse_user_id: user.id, name, email: user.email ?? '' });
      if (xi?.xi_user_id) await admin.from('profiles').update({ xi_user_id: xi.xi_user_id }).eq('id', user.id);
    } catch (e) {
      console.error('[auth/social] rewards account:', e instanceof Error ? e.message : e);
    }
  }

  const { error: dobError } = await admin.from('profiles').update({ date_of_birth: dob }).eq('id', user.id).is('date_of_birth', null);
  if (dobError) return { success: false, error: 'Could not save your date of birth.' };

  if (!under18) return { success: true, guardianEmailSent: true };
  const sent = await requestGuardianConsent(user.id, guardian);
  // The date is saved, so the account is held by the lock and the guardian prompt can send the email again.
  return { success: true, guardianEmailSent: sent.success };
}
