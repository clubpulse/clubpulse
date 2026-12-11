'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { requireUser } from '@/lib/auth/server';
import { recordConsent } from '@/lib/admin/parent-service';
import { childAccess, CONSENT_TYPES, parseRegisterJunior, registerJunior } from '@/lib/mobile/club-data';
import type { ConsentAction, ConsentType } from '@/lib/types/parent';

async function meta() {
  const h = await headers();
  return {
    ip_address: (h.get('x-forwarded-for') ?? h.get('x-real-ip') ?? '').split(',')[0].trim() || undefined,
    user_agent: h.get('user-agent') ?? undefined,
  };
}

/** Registers a child on the caller's account. The same checks as POST /api/juniors. */
export async function registerJuniorAction(input: unknown) {
  const user = await requireUser();
  const parsed = parseRegisterJunior(input);
  if (!parsed.success) return parsed;
  const result = await registerJunior(user.id, parsed.data, await meta());
  if (result.success) revalidatePath('/parent/juniors');
  return result;
}

/** Gives or withdraws one consent. Only a linked parent can do this. */
export async function setJuniorConsentAction(childId: string, consentType: string, granted: boolean) {
  const user = await requireUser();
  if (!(CONSENT_TYPES as readonly string[]).includes(consentType)) return { success: false as const, error: 'Invalid consent' };
  if ((await childAccess(user.id, childId)) !== 'parent') return { success: false as const, error: 'Not found' };
  const result = await recordConsent(
    childId,
    user.id,
    consentType as ConsentType,
    (granted ? 'granted' : 'withdrawn') as ConsentAction,
    await meta(),
  );
  if (result.success) revalidatePath(`/parent/juniors/${childId}`);
  return result;
}
