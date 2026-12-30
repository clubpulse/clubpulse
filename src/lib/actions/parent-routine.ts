'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth/server';
import { parentSaveRecovery, parentSaveRoutine, parentTick } from '@/lib/parent/routine';

export async function saveChildRoutine(childId: string, ids: unknown) {
  const user = await requireUser();
  const r = await parentSaveRoutine(user.id, childId, ids);
  if (r.success) revalidatePath('/parent/routine');
  return r;
}

export async function tickChildRoutine(childId: string, itemId: string, ticked: boolean) {
  const user = await requireUser();
  const r = await parentTick(user.id, childId, itemId, ticked);
  if (r.success) revalidatePath('/parent/routine');
  return r;
}

export async function saveChildRecovery(childId: string, input: unknown) {
  const user = await requireUser();
  const r = await parentSaveRecovery(user.id, childId, input);
  if (r.success) revalidatePath('/parent/routine');
  return r;
}
