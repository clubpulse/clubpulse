// Server-only. Age in years for the age band and the ECB workload tables. A date of birth on the profile wins (the
// account already has to give one); age_years is for accounts that have none. Asked once, changeable in Profile.
import { createAdminClient } from '@/lib/supabase/admin';
import { MAX_AGE, MIN_AGE, bandForAge, type Band } from '@/lib/academy-v1/rules';

export type AgeInfo = { age: number | null; band: Band | null; source: 'dob' | 'profile' | null };

export function ageFromDob(dob: string, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dob);
  if (!m) return null;
  let age = now.getUTCFullYear() - Number(m[1]);
  if (now.getUTCMonth() + 1 < Number(m[2]) || (now.getUTCMonth() + 1 === Number(m[2]) && now.getUTCDate() < Number(m[3]))) age -= 1;
  return age >= 0 && age <= 120 ? age : null;
}

export async function getAgeInfo(userId: string): Promise<AgeInfo> {
  const admin = createAdminClient();
  const { data } = await admin.from('profiles').select('age_years, date_of_birth').eq('id', userId).maybeSingle();
  const fromDob = data?.date_of_birth ? ageFromDob(String(data.date_of_birth)) : null;
  if (fromDob != null) return { age: fromDob, band: bandForAge(fromDob), source: 'dob' };
  const stored = typeof data?.age_years === 'number' ? data.age_years : null;
  return { age: stored, band: bandForAge(stored), source: stored != null ? 'profile' : null };
}

export async function saveAgeYears(userId: string, age: unknown): Promise<{ ok: true; info: AgeInfo } | { ok: false; status: number; error: string }> {
  if (typeof age !== 'number' || !Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) {
    return { ok: false, status: 400, error: `Enter your age in whole years, from ${MIN_AGE} to ${MAX_AGE}.` };
  }
  const current = await getAgeInfo(userId);
  if (current.source === 'dob') return { ok: false, status: 409, error: 'Your age comes from your date of birth.' };
  const { error } = await createAdminClient().from('profiles').update({ age_years: age }).eq('id', userId);
  if (error) return { ok: false, status: 500, error: 'Could not save your age. Please try again.' };
  return { ok: true, info: { age, band: bandForAge(age), source: 'profile' } };
}
