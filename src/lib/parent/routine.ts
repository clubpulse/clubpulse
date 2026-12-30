// Parent access to a linked junior's routine, recovery log and fitness bands. Rows stay on the child's user id.

import { createAdminClient } from '@/lib/supabase/admin';
import { wellnessSubjectFor } from '@/lib/wellness/eligibility-server';
import { wellnessDecisionForChild, type WellnessFeature } from '@/lib/wellness/eligibility';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { ROUTINE_BLOCKS } from '@/lib/wellness/v1';
import { cleanRoutine } from '@/lib/wellness/trend';
import { recoveryLogFor, saveRecoveryFor, type RecoveryRow } from '@/lib/wellness/service';
import { ukToday } from '@/lib/utils/uk-date';
import { bandsFor } from '@/lib/wellness/fitness';

const ALL_CHECKLIST_ITEM_IDS: ReadonlySet<string> = new Set(ROUTINE_BLOCKS.map((b) => b.id));

export type LinkedChild = {
  childId: string;
  firstName: string;
  lastName: string;
  linkedUserId: string;
};

export async function verifiedChildForParent(parentId: string, childId: string): Promise<LinkedChild | null> {
  const admin = createAdminClient();
  const { data } = await admin.from('parent_child_links').select('verified_at, child_profiles ( id, first_name, last_name, linked_user_id )').eq('parent_id', parentId).eq('child_id', childId).maybeSingle();
  if (!data?.verified_at) return null;
  const child = (Array.isArray(data.child_profiles) ? data.child_profiles[0] : data.child_profiles) as { id: string; first_name: string; last_name: string; linked_user_id: string | null } | null;
  if (!child?.linked_user_id) return null;
  return { childId: child.id, firstName: child.first_name, lastName: child.last_name, linkedUserId: child.linked_user_id };
}

export async function listVerifiedChildren(parentId: string): Promise<LinkedChild[]> {
  const admin = createAdminClient();
  const { data } = await admin.from('parent_child_links').select('child_id, verified_at, child_profiles ( id, first_name, last_name, linked_user_id )').eq('parent_id', parentId).not('verified_at', 'is', null);
  return ((data ?? []) as Array<{ child_profiles: unknown }>).flatMap((row) => {
    const child = (Array.isArray(row.child_profiles) ? row.child_profiles[0] : row.child_profiles) as { id: string; first_name: string; last_name: string; linked_user_id: string | null } | null;
    return child?.linked_user_id ? [{ childId: child.id, firstName: child.first_name, lastName: child.last_name, linkedUserId: child.linked_user_id }] : [];
  });
}

async function childAllows(linkedUserId: string, feature: WellnessFeature) {
  return wellnessDecisionForChild(feature, await wellnessSubjectFor(linkedUserId));
}

export async function parentRoutineFor(parentId: string, childId: string) {
  const child = await verifiedChildForParent(parentId, childId);
  if (!child) return { ok: false as const, error: 'This junior is not linked to your account yet.' };
  const access = await childAllows(child.linkedUserId, 'routine');
  if (!access.allowed) return { ok: false as const, error: access.message ?? 'Not available.' };
  const admin = createAdminClient();
  const [r, t] = await Promise.all([
    admin.from('wellness_routines').select('item_ids').eq('user_id', child.linkedUserId).maybeSingle(),
    admin.from('wellness_checklist_ticks').select('item_id').eq('user_id', child.linkedUserId).eq('check_date', ukToday()),
  ]);
  return { ok: true as const, child, itemIds: (r.data?.item_ids as string[] | undefined) ?? [], ticks: (t.data ?? []).map((x) => x.item_id as string) };
}

export async function parentSaveRoutine(parentId: string, childId: string, ids: unknown) {
  const child = await verifiedChildForParent(parentId, childId);
  if (!child) return { success: false as const, error: 'This junior is not linked to your account yet.' };
  const access = await childAllows(child.linkedUserId, 'routine');
  if (!access.allowed) return { success: false as const, error: access.message ?? 'Not available.' };
  const clean = cleanRoutine(ids, ALL_CHECKLIST_ITEM_IDS);
  const { error } = await createAdminClient().from('wellness_routines').upsert({ user_id: child.linkedUserId, item_ids: clean, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) return { success: false as const, error: 'Something went wrong. Please try again.' };
  return { success: true as const };
}

export async function parentTick(parentId: string, childId: string, itemId: string, ticked: boolean) {
  const child = await verifiedChildForParent(parentId, childId);
  if (!child) return { success: false as const, error: 'This junior is not linked to your account yet.' };
  const access = await childAllows(child.linkedUserId, 'routine');
  if (!access.allowed) return { success: false as const, error: access.message ?? 'Not available.' };
  if (!ALL_CHECKLIST_ITEM_IDS.has(itemId)) return { success: false as const, error: 'Unknown checklist item.' };
  const admin = createAdminClient();
  const date = ukToday();
  const { error } = ticked
    ? await admin.from('wellness_checklist_ticks').upsert({ user_id: child.linkedUserId, check_date: date, item_id: itemId }, { onConflict: 'user_id,check_date,item_id' })
    : await admin.from('wellness_checklist_ticks').delete().eq('user_id', child.linkedUserId).eq('check_date', date).eq('item_id', itemId);
  if (error) return { success: false as const, error: 'Something went wrong. Please try again.' };
  return { success: true as const };
}

export async function parentRecoveryFor(parentId: string, childId: string): Promise<{ ok: true; child: LinkedChild; rows: RecoveryRow[]; logAllowed: boolean; age: number | null } | { ok: false; error: string }> {
  const child = await verifiedChildForParent(parentId, childId);
  if (!child) return { ok: false, error: 'This junior is not linked to your account yet.' };
  const access = await childAllows(child.linkedUserId, 'recovery_education');
  if (!access.allowed) return { ok: false, error: access.message ?? 'Not available.' };
  const log = await childAllows(child.linkedUserId, 'recovery_log');
  const rows = log.allowed ? await recoveryLogFor(child.linkedUserId) : { success: true as const, data: [] as RecoveryRow[] };
  const { age } = await getAgeInfo(child.linkedUserId);
  return { ok: true, child, rows: rows.success ? rows.data : [], logAllowed: log.allowed, age };
}

export async function parentSaveRecovery(parentId: string, childId: string, input: unknown) {
  const child = await verifiedChildForParent(parentId, childId);
  if (!child) return { success: false as const, error: 'This junior is not linked to your account yet.' };
  const access = await childAllows(child.linkedUserId, 'recovery_log');
  if (!access.allowed) return { success: false as const, error: access.message ?? 'Not available.' };
  return saveRecoveryFor(child.linkedUserId, input);
}

export async function parentFitnessFor(parentId: string, childId: string) {
  const child = await verifiedChildForParent(parentId, childId);
  if (!child) return { ok: false as const, error: 'This junior is not linked to your account yet.' };
  const access = await childAllows(child.linkedUserId, 'fitness_bands');
  if (!access.allowed) return { ok: false as const, error: access.message ?? 'Not available.' };
  const subject = await wellnessSubjectFor(child.linkedUserId);
  const bands = bandsFor({ junior: true, age: subject.age });
  return { ok: true as const, child, bands, age: subject.age };
}
