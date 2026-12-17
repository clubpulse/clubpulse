// Server-only. Reads and writes the setup answers. Every lookup of the new columns fails open: until the migration
// that adds them is applied, a failed lookup means "setup finished", so nobody is sent to /onboarding by mistake.

import { createAdminClient } from '@/lib/supabase/admin';
import { ageOn } from '@/lib/community/age';
import {
  SELF_SERVE_SETUP_ROLES, analyseHandFor, cleanAnswers, communityBattingStyle, communityBowlingStyle, communityPrimaryRole, netlabHandFor, profileColumns,
  type SetupAnswers, type SetupRole,
} from '@/lib/onboarding/setup';

const FIELDS = 'onboarding_completed_at, batting_order, bowling_arm, bowling_type, keeps_wicket, player_goals, preferred_units, club_or_academy';

/** True only when the profile exists, the column exists and it is still empty. Any error or a missing column is false. */
export async function needsOnboarding(userId: string): Promise<boolean> {
  try {
    const { data, error } = await createAdminClient().from('profiles').select('onboarding_completed_at').eq('id', userId).maybeSingle();
    if (error || !data) return false;
    return (data as { onboarding_completed_at: string | null }).onboarding_completed_at == null;
  } catch {
    return false;
  }
}

export type OnboardingState = {
  completed: boolean;
  /** What is saved so far, so the flow can be edited from Profile. */
  answers: SetupAnswers;
  fullName: string;
  hasDateOfBirth: boolean;
  /** Under 18, from the saved date of birth. */
  junior: boolean;
  roles: SetupRole[];
  /** The hand /analyse and Net Lab start with, for the player's defaults */
  hand: 'right' | 'left' | null;
};

export async function getOnboardingState(userId: string): Promise<OnboardingState> {
  const admin = createAdminClient();
  const base = await admin.from('profiles').select('full_name, date_of_birth').eq('id', userId).maybeSingle();
  const dob = (base.data as { date_of_birth?: string | null } | null)?.date_of_birth ?? null;
  const age = dob ? ageOn(dob) : null;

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
    completed, answers, fullName: String((base.data as { full_name?: string } | null)?.full_name ?? ''),
    hasDateOfBirth: !!dob, junior: age !== null && age < 18, roles,
    hand: analyseHandFor(answers),
  };
}

export type CompleteResult = { ok: true } | { ok: false; status: number; error: string };

/**
 * Saves the answers and marks setup finished. Adds the chosen role when it is one a person may add for themselves.
 * Syncs the batting hand to Net Lab and the cricket profile to Community so those start with the same defaults, except
 * for under-18s, who stay out of the Community. The values are cleaned here whatever the browser sent.
 */
export async function completeOnboarding(userId: string, input: unknown): Promise<CompleteResult> {
  const answers = cleanAnswers(input);
  if (!answers.role) return { ok: false, status: 400, error: 'Choose who is setting up.' };
  const admin = createAdminClient();

  const { data: me } = await admin.from('profiles').select('date_of_birth').eq('id', userId).maybeSingle();
  if (!me) return { ok: false, status: 404, error: 'Profile not found.' };
  const dob = (me as { date_of_birth?: string | null }).date_of_birth ?? null;
  const age = dob ? ageOn(dob) : null;
  const junior = age !== null && age < 18;

  if (SELF_SERVE_SETUP_ROLES.includes(answers.role)) {
    const { data: have } = await admin.from('user_roles').select('role').eq('user_id', userId);
    const held = new Set((have ?? []).map((r) => (r as { role: string }).role));
    // A junior is never given the coach or parent roles by answering a question
    if (!held.has(answers.role) && !(junior && answers.role !== 'player')) {
      await admin.from('user_roles').insert({ user_id: userId, role: answers.role, is_primary: held.size === 0 });
    }
  }

  const { error } = await admin.from('profiles').update({ ...profileColumns(answers), onboarding_completed_at: new Date().toISOString() }).eq('id', userId);
  if (error) return { ok: false, status: 500, error: 'Could not save your setup. Please try again.' };

  // Defaults for Net Lab and Community. A failure here must not undo a finished setup.
  try {
    const hand = netlabHandFor(answers.battingHand);
    if (hand) await admin.from('netlab_profiles').upsert({ user_id: userId, batting_hand: hand }, { onConflict: 'user_id' });
    if (!junior && answers.role === 'player') {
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
