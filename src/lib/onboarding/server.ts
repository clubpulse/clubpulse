// Server-only. Reads and writes the setup answers. Every lookup of the new columns fails open: until the migration
// that adds them is applied, a failed lookup means "setup finished", so nobody is sent to /onboarding by mistake.

import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import { isPlausibleDob } from '@/lib/community/age';
import { playerIsUnder18 } from '@/lib/net-lab/contest/opponents';
import {
  analyseHandFor, cleanAnswers, communityBattingStyle, communityBowlingStyle, communityPrimaryRole, netlabHandFor, profileColumns, roleGrantedBySetup,
  type SetupAnswers, type SetupRole,
} from '@/lib/onboarding/setup';

const FIELDS = 'onboarding_completed_at, batting_order, bowling_arm, bowling_type, keeps_wicket, player_goals, preferred_units, club_or_academy';

/** True only when the profile exists, the column exists and it is still empty. Any error or a missing column is false. */
export const needsOnboarding = cache(async (userId: string): Promise<boolean> => {
  try {
    const { data, error } = await createAdminClient().from('profiles').select('onboarding_completed_at').eq('id', userId).maybeSingle();
    if (error || !data) return false;
    return (data as { onboarding_completed_at: string | null }).onboarding_completed_at == null;
  } catch {
    return false;
  }
});

export type OnboardingState = {
  completed: boolean;
  /** What is saved so far, so the flow can be edited from Profile. */
  answers: SetupAnswers;
  fullName: string;
  hasDateOfBirth: boolean;
  /**
   * Fail closed, same rule as profile_is_under_18 and playerIsUnder18: a club junior mark wins,
   * a missing age counts as under 18 unless every active club membership is marked adult, and a
   * stored age_years is used only when the date of birth itself is missing.
   */
  junior: boolean;
  /** An active club membership is marked junior. This wins over a date of birth that says 18 or over. */
  clubJunior: boolean;
  roles: SetupRole[];
  /** The hand /analyse and Net Lab start with, for the player's defaults */
  hand: 'right' | 'left' | null;
};

type MemberMark = { is_junior?: boolean | null; is_active?: boolean | null };

/** The first ten characters of a stored date, when they are a believable date of birth. */
function dateOnly(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const day = value.slice(0, 10);
  return isPlausibleDob(day) ? day : null;
}

function asYears(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return null;
}

/**
 * The safeguarding age for setup. `members === null` means the club marks could not be read, which
 * counts as under 18 so a failed lookup is never treated as an adult.
 */
export function under18ForAccount(input: {
  hasProfile: boolean;
  dateOfBirth: string | null;
  ageYears: number | null;
  members: MemberMark[] | null;
}): { under18: boolean; clubJunior: boolean } {
  if (!input.hasProfile || input.members == null) return { under18: true, clubJunior: input.hasProfile && input.members == null };
  const active = input.members.filter((m) => m.is_active !== false);
  const clubJunior = active.some((m) => m.is_junior === true);
  return {
    clubJunior,
    under18: playerIsUnder18({
      hasProfile: true,
      dateOfBirth: input.dateOfBirth,
      ageYears: input.ageYears,
      clubJunior,
      clubAdult: active.length > 0 && active.every((m) => m.is_junior === false),
    }),
  };
}

type AgeSnapshot = {
  found: boolean;
  readError: boolean;
  fullName: string;
  dob: string | null;
  under18: boolean;
  clubJunior: boolean;
};

async function accountAge(userId: string): Promise<AgeSnapshot> {
  const admin = createAdminClient();
  const { data, error } = await admin.from('profiles').select('full_name, date_of_birth, age_years').eq('id', userId).maybeSingle();
  if (error || !data) {
    return { found: false, readError: !!error, fullName: '', dob: null, under18: true, clubJunior: false };
  }
  const row = data as { full_name?: string | null; date_of_birth?: unknown; age_years?: unknown };
  const dob = dateOnly(row.date_of_birth);
  const { data: members, error: memberError } = await admin.from('club_members').select('is_junior, is_active').eq('user_id', userId);
  const judged = under18ForAccount({
    hasProfile: true,
    dateOfBirth: dob,
    ageYears: asYears(row.age_years),
    members: memberError ? null : ((members ?? []) as MemberMark[]),
  });
  return { found: true, readError: false, fullName: String(row.full_name ?? ''), dob, under18: judged.under18, clubJunior: judged.clubJunior };
}

export async function getOnboardingState(userId: string): Promise<OnboardingState> {
  const admin = createAdminClient();
  const age = await accountAge(userId);

  let completed = true;
  let answers: SetupAnswers = {};
  try {
    const { data, error } = await admin.from('profiles').select(FIELDS).eq('id', userId).maybeSingle();
    if (!error && data) {
      const r = data as Record<string, unknown>;
      completed = r.onboarding_completed_at != null;
      answers = cleanAnswers({
        battingOrder: r.batting_order, bowlingArm: r.bowling_arm, bowlingType: r.bowling_type, keepsWicket: r.keeps_wicket ?? undefined,
        goals: r.player_goals ?? undefined, clubOrAcademy: r.club_or_academy ?? undefined, units: r.preferred_units,
      });
    }
  } catch { /* the columns are not there yet */ }

  let battingHand: 'right' | 'left' | undefined;
  try {
    const { data } = await admin.from('netlab_profiles').select('batting_hand').eq('user_id', userId).maybeSingle();
    const h = (data as { batting_hand?: string } | null)?.batting_hand;
    if (h === 'RHB') battingHand = 'right'; else if (h === 'LHB') battingHand = 'left';
  } catch { /* no Net Lab row yet */ }
  if (battingHand) answers.battingHand = battingHand;

  const { data: roleRows } = await admin.from('user_roles').select('role').eq('user_id', userId);
  const roles = (roleRows ?? []).map((r) => (r as { role: string }).role).filter((r): r is SetupRole => r === 'player' || r === 'coach' || r === 'parent' || r === 'club_admin');
  if (roles.length === 1) answers.role = roles[0];

  return {
    completed, answers, fullName: age.fullName,
    hasDateOfBirth: !!age.dob, junior: age.under18, clubJunior: age.clubJunior, roles,
    hand: analyseHandFor(answers),
  };
}

export type CompleteResult = { ok: true } | { ok: false; status: number; error: string };

/**
 * Saves the answers and marks setup finished. Adds player, or parent on a confirmed adult account.
 * Coach and club official are not written onto user_roles. The screen sends that person to join their club,
 * where a club admin grants the role.
 * Syncs the batting hand to Net Lab and, for an adult player, the cricket profile to Community.
 * Under-18s and anyone whose age is not known stay out of the Community. The date of birth is saved
 * by its own action before this runs; finishing without one is refused. The values are cleaned here
 * whatever the browser sent. Profile can call this again to edit the answers, and that still grants nothing privileged.
 */
export async function completeOnboarding(userId: string, input: unknown): Promise<CompleteResult> {
  const answers = cleanAnswers(input);
  if (!answers.role) return { ok: false, status: 400, error: 'Choose who is setting up.' };
  const admin = createAdminClient();
  const age = await accountAge(userId);
  if (age.readError) return { ok: false, status: 500, error: 'Could not save your setup. Please try again.' };
  if (!age.found) return { ok: false, status: 404, error: 'Profile not found.' };
  // The role step saves the date of birth before the rest of the flow. A direct post with none is refused,
  // so an unknown age cannot be treated as an adult and written into a role or the Community.
  if (!age.dob) return { ok: false, status: 400, error: 'Add your date of birth before finishing setup. It is kept private.' };

  if (roleGrantedBySetup(answers.role, age.under18)) {
    const { data: have } = await admin.from('user_roles').select('role').eq('user_id', userId);
    const held = new Set((have ?? []).map((r) => (r as { role: string }).role));
    if (!held.has(answers.role)) {
      await admin.from('user_roles').insert({ user_id: userId, role: answers.role, is_primary: held.size === 0 });
    }
  }

  const { error } = await admin.from('profiles').update({ ...profileColumns(answers), onboarding_completed_at: new Date().toISOString() }).eq('id', userId);
  if (error) return { ok: false, status: 500, error: 'Could not save your setup. Please try again.' };

  // Defaults for Net Lab and Community. A failure here must not undo a finished setup.
  try {
    const hand = netlabHandFor(answers.battingHand);
    if (hand) await admin.from('netlab_profiles').upsert({ user_id: userId, batting_hand: hand }, { onConflict: 'user_id' });
    if (!age.under18 && answers.role === 'player') {
      const community: Record<string, unknown> = { user_id: userId };
      const style = communityBattingStyle(answers.battingHand);
      const bowl = communityBowlingStyle(answers.bowlingArm, answers.bowlingType);
      const role = communityPrimaryRole(answers);
      if (style) community.batting_style = style;
      if (bowl) community.bowling_style = bowl;
      if (role) community.primary_role = role;
      if (Object.keys(community).length > 1) await admin.from('community_profiles').upsert(community, { onConflict: 'user_id' });
    }
  } catch (e) {
    console.error('[onboarding] could not sync defaults:', e instanceof Error ? e.message : e);
  }
  return { ok: true };
}
