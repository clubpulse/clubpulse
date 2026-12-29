'use server';

import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { ukToday } from '@/lib/utils/uk-date';
import type { ReadinessInput } from '@/lib/wellness/readiness';
import { ROUTINE_BLOCKS } from '@/lib/wellness/v1';

const ALL_CHECKLIST_ITEM_IDS: ReadonlySet<string> = new Set(ROUTINE_BLOCKS.map((b) => b.id));
import type { ActionResult } from '@/lib/types/action';
import { createAdminClient } from '@/lib/supabase/admin';
import { lockedAction } from '@/lib/account/lock';
import { wellnessDeniedAction } from '@/lib/wellness/eligibility-server';
import { cleanRoutine, type ReadinessDay } from '@/lib/wellness/trend';
import {
  deleteRecoveryFor, friendly, readinessTrendFor, recoveryLogFor, saveReadinessFor, saveRecoveryFor,
  type RecoveryRow as Recovery,
} from '@/lib/wellness/service';

export type WellnessToday = {
  date: string;
  readiness: (Required<Omit<ReadinessInput, 'notes'>> & { notes: string | null }) | null;
  ticks: string[];
};

export async function getWellnessToday(): Promise<ActionResult<WellnessToday>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'checkin'); if (denied) return denied; }
  const supabase = await createClient();
  const date = ukToday();
  const [r, t] = await Promise.all([
    supabase.from('wellness_readiness').select('sleep, mood, soreness, stress, notes').eq('user_id', user.id).eq('check_date', date).maybeSingle(),
    supabase.from('wellness_checklist_ticks').select('item_id').eq('user_id', user.id).eq('check_date', date),
  ]);
  if (r.error) return { success: false, error: friendly(r.error) };
  if (t.error) return { success: false, error: friendly(t.error) };
  return { success: true, data: { date, readiness: r.data ?? null, ticks: (t.data ?? []).map((x) => x.item_id as string) } };
}

export async function saveReadiness(input: unknown): Promise<ActionResult<null>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'checkin'); if (denied) return denied; }
  const denied = await lockedAction(user.id);
  if (denied) return denied;
  const r = await saveReadinessFor(user.id, input);
  if (r.success) revalidatePath('/wellness');
  return r;
}

export async function setChecklistTick(itemId: string, ticked: boolean): Promise<ActionResult<null>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'routine'); if (denied) return denied; }
  const denied = await lockedAction(user.id);
  if (denied) return denied;
  if (!ALL_CHECKLIST_ITEM_IDS.has(itemId)) return { success: false, error: 'Unknown checklist item.' };
  const supabase = await createClient();
  const date = ukToday();
  const { error } = ticked
    ? await supabase.from('wellness_checklist_ticks').upsert({ user_id: user.id, check_date: date, item_id: itemId }, { onConflict: 'user_id,check_date,item_id' })
    : await supabase.from('wellness_checklist_ticks').delete().eq('user_id', user.id).eq('check_date', date).eq('item_id', itemId);
  if (error) return { success: false, error: friendly(error) };
  return { success: true, data: null };
}

// ── Full pillar: trend, routine, recovery log, sharing ──────────────────────────────────────────


export async function getReadinessTrend(): Promise<ActionResult<{ days: string[]; rows: ReadinessDay[] }>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'checkin'); if (denied) return denied; }
  return readinessTrendFor(user.id);
}

export async function getMyRoutine(): Promise<ActionResult<{ itemIds: string[]; ticks: string[] }>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'routine'); if (denied) return denied; }
  const supabase = await createClient();
  const [r, t] = await Promise.all([
    supabase.from('wellness_routines').select('item_ids').eq('user_id', user.id).maybeSingle(),
    supabase.from('wellness_checklist_ticks').select('item_id').eq('user_id', user.id).eq('check_date', ukToday()),
  ]);
  if (r.error) return { success: false, error: friendly(r.error) };
  if (t.error) return { success: false, error: friendly(t.error) };
  return { success: true, data: { itemIds: (r.data?.item_ids as string[] | undefined) ?? [], ticks: (t.data ?? []).map((x) => x.item_id as string) } };
}

export async function saveMyRoutine(ids: unknown): Promise<ActionResult<null>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'routine'); if (denied) return denied; }
  const denied = await lockedAction(user.id);
  if (denied) return denied;
  const clean = cleanRoutine(ids, ALL_CHECKLIST_ITEM_IDS);
  const supabase = await createClient();
  const { error } = await supabase.from('wellness_routines').upsert({ user_id: user.id, item_ids: clean, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) return { success: false, error: friendly(error) };
  revalidatePath('/wellness/routine');
  return { success: true, data: null };
}

export type RecoveryRow = Recovery;

export async function getRecoveryLog(): Promise<ActionResult<RecoveryRow[]>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'recovery_log'); if (denied) return denied; }
  return recoveryLogFor(user.id);
}

export async function saveRecovery(input: unknown): Promise<ActionResult<null>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'recovery_log'); if (denied) return denied; }
  const denied = await lockedAction(user.id);
  if (denied) return denied;
  const r = await saveRecoveryFor(user.id, input);
  if (r.success) revalidatePath('/wellness/recovery');
  return r;
}

export async function deleteRecovery(id: string): Promise<ActionResult<null>> {
  const user = await requireUser();
  { const denied = await wellnessDeniedAction(user.id, 'recovery_log'); if (denied) return denied; }
  const denied = await lockedAction(user.id);
  if (denied) return denied;
  const r = await deleteRecoveryFor(user.id, id);
  if (r.success) revalidatePath('/wellness/recovery');
  return r;
}
