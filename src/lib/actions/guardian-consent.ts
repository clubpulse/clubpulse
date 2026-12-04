'use server';

import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth/server';
import { resendGuardianConsentFor, type ConsentResult } from '@/lib/community/guardian-consent';

/**
 * The signed-in person sends or corrects the guardian email. Hidden once a verified parent or a confirmation exists.
 * Not behind the account lock: a locked under-18, including 13 to 17 and a club junior whose date says 18 or over, is who this is for.
 */
export async function resendGuardianConsent(email: unknown): Promise<ConsentResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: 'Please sign in again.' };
  const result = await resendGuardianConsentFor(user.id, email);
  if (result.success) revalidatePath('/', 'layout');
  return result;
}
