// Server-only. Looks the person up and applies `adultServiceDecision`. Not cached across requests.
// Reads the same records as the under-18 lock, and does so whether or not UNDER_18_LOCK_ENABLED is on, so the
// flag is untouched but a junior can never reach an adult-only commercial service by address or by action.
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { adultServiceDecision, type AdultDecision } from './adult-services';

export async function adultServiceAccess(userId: string): Promise<AdultDecision> {
  try {
    return adultServiceDecision(await accountLockFor(createAdminClient(), userId));
  } catch {
    // A lookup that cannot show adulthood is a refusal, never a pass.
    return { allowed: false, reason: 'age_unknown', message: 'We could not check your age just now. Try again in a moment.' };
  }
}

/** For server actions: the refusal result, else null. */
export async function adultServiceDeniedAction(userId: string): Promise<{ success: false; error: string } | null> {
  const d = await adultServiceAccess(userId);
  return d.allowed ? null : { success: false, error: d.message };
}

/** For API routes: a 403, else null. */
export async function refuseIfNotAdult(userId: string): Promise<NextResponse | null> {
  const d = await adultServiceAccess(userId);
  return d.allowed ? null : NextResponse.json({ error: d.message, reason: d.reason, adultOnly: true }, { status: 403 });
}
