// Who may be named as the other player in a Net Lab contest. Pure aside from the profile read.
// An adult plays an adult. An under-18 plays an under-18. A missing profile is not an opponent.
// A club junior mark counts as under 18 even when the date of birth says otherwise. When age is not
// known, only a club that has marked every active membership adult is treated as an adult.

import type { SupabaseClient } from '@supabase/supabase-js';
import { ageOn } from '@/lib/community/age';

export type ContestPlayer = {
  exists: boolean;
  under18: boolean;
};

export function playerIsUnder18(input: {
  hasProfile: boolean;
  dateOfBirth: string | null;
  ageYears: number | null;
  clubJunior: boolean;
  /** Every active club membership is marked adult. */
  clubAdult: boolean;
}): boolean {
  if (!input.hasProfile) return true;
  if (input.clubJunior) return true;
  const age = input.dateOfBirth ? ageOn(input.dateOfBirth) : input.ageYears;
  if (age == null) return !input.clubAdult;
  return age < 18;
}

export function mayPlayContest(
  caller: ContestPlayer,
  opponent: ContestPlayer,
): { ok: true } | { ok: false; error: string; status: number } {
  if (!caller.exists || !opponent.exists) return { ok: false, error: 'Choose a player to play against.', status: 404 };
  if (caller.under18 !== opponent.under18) return { ok: false, error: 'You can only play someone in your own age group.', status: 403 };
  return { ok: true };
}

type ProfileRow = { id?: string; date_of_birth?: string | null; age_years?: number | null };
type MemberRow = { is_junior?: boolean | null; is_active?: boolean | null };

export async function loadContestPlayer(db: SupabaseClient, userId: string): Promise<ContestPlayer> {
  const { data: profile } = await db.from('profiles').select('id, date_of_birth, age_years').eq('id', userId).maybeSingle();
  const row = profile as ProfileRow | null;
  if (!row?.id) return { exists: false, under18: true };
  const { data: members } = await db.from('club_members').select('is_junior, is_active').eq('user_id', userId);
  const active = ((members ?? []) as MemberRow[]).filter((m) => m.is_active !== false);
  const dob = row.date_of_birth == null ? null : String(row.date_of_birth).slice(0, 10);
  const ageYears = typeof row.age_years === 'number' ? row.age_years : null;
  return {
    exists: true,
    under18: playerIsUnder18({
      hasProfile: true,
      dateOfBirth: dob,
      ageYears,
      clubJunior: active.some((m) => m.is_junior === true),
      clubAdult: active.length > 0 && active.every((m) => m.is_junior === false),
    }),
  };
}
