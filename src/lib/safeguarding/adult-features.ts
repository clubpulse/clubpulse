// Feature-specific age eligibility for Wellness and Coach AI.
//
// Launch policy: under-18 accounts, including those with parental consent, do not use Wellness or Coach AI.
// This is enforced here, on the server, for every page, API route and server action of those two features.
// It does not depend on hidden navigation, and it does not depend on UNDER_18_LOCK_ENABLED: the global account
// lock decides whether an account can use SHIFTUP at all; this decides whether an account is old enough for
// these two features. Both run; neither replaces the other.
//
// Who counts as under 18 is the same rule the account lock uses (lockStatus): a date of birth under 18, or any
// active club membership marked junior (one junior mark wins). An unknown date of birth is NOT eligible, whatever
// the club marks say: club_members.is_junior defaults to false, so "false" cannot tell "marked adult" from "never
// marked" and is not evidence of age. (The account lock still lets a club-marked adult without a date of birth
// carry on; that is its own policy and is unchanged. These two features need a known date of birth.)
// Any lookup failure refuses. The database enforces the same rule: public.is_adult_for_features().
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { lockStatus, loadLockInput, type LockInput } from '@/lib/account/lock';

export type AdultFeatureDenial = 'under_18' | 'age_unknown' | 'check_failed';
export type AdultFeatureDecision = { eligible: true } | { eligible: false; reason: AdultFeatureDenial };

export const ADULT_FEATURE_MESSAGES: Record<AdultFeatureDenial, string> = {
  under_18: 'This feature is not available on under-18 accounts.',
  age_unknown: 'Add your date of birth to check whether this feature is available to you.',
  check_failed: 'We could not check whether this feature is available to you. Please try again shortly.',
};

/** Pure. The same junior test as the account lock; an unknown date of birth is never eligible. */
export function adultFeatureDecision(input: LockInput, today: Date = new Date()): AdultFeatureDecision {
  const state = lockStatus(input, today);
  if (state.junior) return { eligible: false, reason: 'under_18' };
  if (!input.dob) return { eligible: false, reason: 'age_unknown' };
  return { eligible: true };
}

/** Looks the person up fresh each time (a parent's change must apply at once). Fails closed. */
export async function adultFeatureAccess(userId: string): Promise<AdultFeatureDecision> {
  try {
    return adultFeatureDecision(await loadLockInput(createAdminClient(), userId));
  } catch {
    return { eligible: false, reason: 'check_failed' };
  }
}

/** For API routes. A 403 for an ineligible person, else null. Returns before any feature data is read. */
export async function refuseIfAdultFeatureDenied(userId: string): Promise<NextResponse | null> {
  const d = await adultFeatureAccess(userId);
  return d.eligible ? null : NextResponse.json({ error: ADULT_FEATURE_MESSAGES[d.reason], restricted: true, reason: d.reason }, { status: 403 });
}

/** For server actions. The refusal result for an ineligible person, else null. */
export async function adultFeatureAction(userId: string): Promise<{ success: false; error: string } | null> {
  const d = await adultFeatureAccess(userId);
  return d.eligible ? null : { success: false, error: ADULT_FEATURE_MESSAGES[d.reason] };
}
