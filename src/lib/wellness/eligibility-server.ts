// Server-only. Looks a person up and applies `wellnessDecision`. Used by Wellness pages, server actions and API routes.
// The consent state is read from the same records as the under-18 lock (src/lib/account/lock.ts) but it is read
// even when UNDER_18_LOCK_ENABLED is off, so a junior can never reach a sensitive Wellness feature without consent.
// Adults (not a junior by date of birth or club mark) are unaffected, so with the flag off nothing changes for them.
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { wellnessDecision, type WellnessDecision, type WellnessFeature, type WellnessSubject } from './eligibility';

/** Not cached across requests: a parent's yes or withdrawal must take effect at once. */
export async function wellnessSubjectFor(userId: string): Promise<WellnessSubject> {
  const lock = await accountLockFor(createAdminClient(), userId);
  if (!lock.junior) return { junior: false, age: null, consent: 'granted' };
  const { age } = await getAgeInfo(userId);
  const consent = !lock.locked ? 'granted' : lock.reason === 'consent_withdrawn' ? 'withdrawn' : 'missing';
  return { junior: true, age, consent };
}

export async function wellnessAccessFor(userId: string, feature: WellnessFeature): Promise<WellnessDecision> {
  return wellnessDecision(feature, await wellnessSubjectFor(userId));
}

/** For API routes: a 403 when this person may not use the feature, else null. Any junior failure is refused, whatever the flag. */
export async function refuseIfWellnessDenied(userId: string, feature: WellnessFeature): Promise<NextResponse | null> {
  const d = await wellnessAccessFor(userId, feature);
  return d.allowed ? null : NextResponse.json({ error: d.message, reason: d.reason, wellness: true }, { status: 403 });
}

/** For server actions: the refusal result, else null. */
export async function wellnessDeniedAction(userId: string, feature: WellnessFeature): Promise<{ success: false; error: string } | null> {
  const d = await wellnessAccessFor(userId, feature);
  return d.allowed ? null : { success: false, error: d.message ?? 'Not available.' };
}
