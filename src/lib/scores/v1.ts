// Scores V1: role-based earning (27 December 2026). Tight scale, no caps, strict once-per-real-event.
//
//   Repeatable actions pay 2 to 6 Scores; milestones pay 15 to 30.
//   Every award carries a reference that names the real event (match, session, lesson, day, shift), and the database
//   refuses a repeat of the same (person, source, reference), so a replay or double tap never pays twice.
//   There is no daily or weekly cap on any of these rules (counts_to_cap = FALSE).
//
// Who earns: Players, Coaches, Parents and anyone volunteering. A Club Admin account (club admin and nothing else)
// never earns and cannot trigger an award. Locked under-18 accounts earn nothing until a parent consents.
//
// Server-only for the award itself. Never throws: a Scores failure must not break the action that earned it.
// Until migration 20261227000002 is applied, awards report `not_ready` and callers may fall back to the older path.
import { createAdminClient } from '@/lib/supabase/admin';
import { isLocked } from '@/lib/account/lock';
import { getPrimaryClubId } from '@/lib/scores/context';
import { onlyClubAdmin, rolesOf } from '@/lib/scores/eligibility';

export type V1Group = 'player' | 'coach' | 'parent' | 'volunteer';

export type V1Rule = { amount: number; group: V1Group; label: string; milestone: boolean };

export const V1_RULES = {
  // Player
  v1_checkin:           { amount: 2,  group: 'player',    label: 'Daily wellness check-in',            milestone: false },
  v1_availability:      { amount: 2,  group: 'player',    label: 'Availability confirmed',             milestone: false },
  v1_clip:              { amount: 4,  group: 'player',    label: 'Clip uploaded and analysed',         milestone: false },
  v1_lesson:            { amount: 3,  group: 'player',    label: 'Academy lesson or quiz completed',   milestone: false },
  v1_feed_post:         { amount: 2,  group: 'player',    label: 'Community post',                     milestone: false },
  v1_match_logged:      { amount: 5,  group: 'player',    label: 'Match played and scorecard logged',  milestone: false },
  v1_streak_7:          { amount: 15, group: 'player',    label: '7-day activity streak',              milestone: true },
  v1_streak_30:         { amount: 30, group: 'player',    label: '30-day activity streak',             milestone: true },
  // Coach
  v1_coach_session:     { amount: 4,  group: 'coach',     label: 'Session logged',                     milestone: false },
  v1_coach_feedback:    { amount: 4,  group: 'coach',     label: 'Player feedback completed',          milestone: false },
  v1_coach_squad:       { amount: 3,  group: 'coach',     label: 'Team sheet published',               milestone: false },
  v1_coach_drill:       { amount: 3,  group: 'coach',     label: 'Drill shared',                       milestone: false },
  v1_coach_10_sessions: { amount: 20, group: 'coach',     label: '10 sessions coached',                milestone: true },
  // Parent
  v1_parent_availability: { amount: 2,  group: 'parent',  label: 'Child availability confirmed',       milestone: false },
  v1_parent_checkin:    { amount: 2,  group: 'parent',    label: 'Fixture check-in',                   milestone: false },
  v1_parent_transport:  { amount: 3,  group: 'parent',    label: 'Matchday support confirmed',         milestone: false },
  v1_parent_10_fixtures:{ amount: 15, group: 'parent',    label: '10 fixtures supported',              milestone: true },
  // Volunteering (any role except Club Admin only)
  v1_volunteer_shift:   { amount: 6,  group: 'volunteer', label: 'Volunteer shift confirmed',          milestone: false },
  v1_volunteer_5_shifts:{ amount: 25, group: 'volunteer', label: '5 volunteer shifts',                 milestone: true },
} as const satisfies Record<string, V1Rule>;

export type V1Source = keyof typeof V1_RULES;

export const isV1Source = (s: string): s is V1Source => Object.prototype.hasOwnProperty.call(V1_RULES, s);

/** Plain labels for the Scores history, for V1 sources. Falls back to the source name made readable. */
export function v1Label(source: string): string | null {
  return isV1Source(source) ? V1_RULES[source].label : null;
}

/** Whether a person with these roles may earn this source. Club Admin-only never does. */
export function mayEarnV1(source: V1Source, roles: string[]): boolean {
  if (onlyClubAdmin(roles)) return false;
  const group = V1_RULES[source].group;
  if (group === 'volunteer') return true;
  return roles.includes(group);
}

/** The reference for each kind of real event. One place so replays always hit the same key. */
export const ref = {
  day: (d: string) => `day:${d}`,
  availability: (fixtureId: string, forUser?: string) => `availability:${fixtureId}${forUser ? `:${forUser}` : ''}`,
  clip: (analysisId: string) => `analysis:${analysisId}`,
  lesson: (lessonId: string) => `lesson:${lessonId}`,
  post: (postId: string) => `post:${postId}`,
  match: (scorecardId: string) => `match:${scorecardId}`,
  session: (sessionId: string) => `session:${sessionId}`,
  feedback: (id: string) => `feedback:${id}`,
  squad: (fixtureId: string) => `squad:${fixtureId}`,
  drill: (id: string) => `drill:${id}`,
  parentCheckin: (fixtureId: string) => `parent_checkin:${fixtureId}`,
  transport: (id: string) => `transport:${id}`,
  shift: (id: string) => `volunteer_shift:${id}`,
  milestone: (kind: string, n: number) => `${kind}:${n}`,
} as const;

/** Consecutive-day streak ending on `today`, from check-in dates (YYYY-MM-DD). */
export function streakEndingOn(dates: string[], today: string): number {
  const have = new Set(dates);
  let n = 0;
  const d = new Date(`${today}T00:00:00Z`);
  while (have.has(d.toISOString().slice(0, 10))) {
    n += 1;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

/** The streak milestone due when the streak reaches `n`: 7 or 30, else null. Repeats every 7 and every 30 days. */
export function streakMilestoneFor(n: number): 'v1_streak_7' | 'v1_streak_30' | null {
  if (n > 0 && n % 30 === 0) return 'v1_streak_30';
  if (n > 0 && n % 7 === 0) return 'v1_streak_7';
  return null;
}

/** A count milestone is due on every multiple of `every`. Returns the multiple (1, 2, ...) or null. */
export function countMilestone(count: number, every: number): number | null {
  return count > 0 && count % every === 0 ? count / every : null;
}

/** Count milestones: after a fresh award of one of `counts`, every `every`-th one also pays `milestone`. */
export const V1_MILESTONES: Partial<Record<V1Source, { milestone: V1Source; counts: V1Source[]; every: number }>> = {
  v1_coach_session: { milestone: 'v1_coach_10_sessions', counts: ['v1_coach_session'], every: 10 },
  v1_parent_availability: { milestone: 'v1_parent_10_fixtures', counts: ['v1_parent_availability', 'v1_parent_checkin', 'v1_parent_transport'], every: 10 },
  v1_parent_checkin: { milestone: 'v1_parent_10_fixtures', counts: ['v1_parent_availability', 'v1_parent_checkin', 'v1_parent_transport'], every: 10 },
  v1_parent_transport: { milestone: 'v1_parent_10_fixtures', counts: ['v1_parent_availability', 'v1_parent_checkin', 'v1_parent_transport'], every: 10 },
  v1_volunteer_shift: { milestone: 'v1_volunteer_5_shifts', counts: ['v1_volunteer_shift'], every: 5 },
};

export type V1Award = { ok: boolean; amount?: number; skipped?: string; error?: string; notReady?: boolean };

export const V1_ERRORS: Record<string, string> = {
  already_awarded: 'You have already earned Scores for this.',
  unknown_source: 'This is not set up yet.',
  account_locked: 'Your account is waiting for a parent to confirm.',
};

/** True when the error means the migration has not been applied yet (function or rule missing). */
export function isNotReady(message: string | undefined | null): boolean {
  if (!message) return false;
  return /award_v1_scores|PGRST202|schema cache|does not exist|unknown_source/i.test(message);
}

/**
 * Pays one V1 action. `reference` must name the real event so a repeat pays nothing. Skips Club Admin-only accounts,
 * people without the role the action needs, and locked under-18 accounts.
 */
export async function awardV1(userId: string, source: V1Source, reference: string, clubId?: string | null): Promise<V1Award> {
  try {
    const admin = createAdminClient();
    const roles = await rolesOf(admin, userId);
    if (onlyClubAdmin(roles)) return { ok: false, skipped: 'club_admin' };
    if (!mayEarnV1(source, roles)) return { ok: false, skipped: 'role' };
    if (await isLocked(userId)) return { ok: false, skipped: 'account_locked' };
    const club = clubId === undefined ? await getPrimaryClubId(userId) : clubId;
    const { data, error } = await admin.rpc('award_v1_scores', { p_user_id: userId, p_source: source, p_reference: reference, p_club_id: club });
    if (error) {
      const notReady = isNotReady(error.message) || isNotReady((error as { code?: string }).code);
      if (!notReady) console.error('[scores/v1] award failed', source, error.message);
      return { ok: false, error: error.message, notReady };
    }
    const r = data as { ok?: boolean; amount?: number; error?: string } | null;
    if (r?.ok) {
      await payMilestone(admin, userId, source, club);
      return { ok: true, amount: r.amount };
    }
    return { ok: false, error: r?.error ?? 'failed', notReady: r?.error === 'unknown_source' };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'failed' };
  }
}

/** After a fresh award, pays the count milestone when the running total just reached a multiple. Never throws. */
async function payMilestone(admin: ReturnType<typeof createAdminClient>, userId: string, source: V1Source, club: string | null): Promise<void> {
  const m = V1_MILESTONES[source];
  if (!m) return;
  try {
    const { count } = await admin.from('scores_ledger').select('id', { count: 'exact', head: true }).eq('user_id', userId).in('source', m.counts);
    const n = countMilestone(count ?? 0, m.every);
    if (n !== null) await admin.rpc('award_v1_scores', { p_user_id: userId, p_source: m.milestone, p_reference: ref.milestone(m.milestone, n), p_club_id: club });
  } catch { /* a milestone must never break the action */ }
}

/**
 * Pays V1, and only when V1 is not set up yet (migration not applied) runs the older award instead, so nothing earned
 * today stops while the migration waits. Club Admin-only accounts never reach the older path either.
 */
export async function awardV1OrLegacy(userId: string, source: V1Source, reference: string, legacy: () => Promise<unknown>, clubId?: string | null): Promise<V1Award> {
  const r = await awardV1(userId, source, reference, clubId);
  if (r.notReady) {
    try {
      if (!onlyClubAdmin(await rolesOf(createAdminClient(), userId))) await legacy();
    } catch { /* the older path must never break the action */ }
  }
  return r;
}

/** Tries each (source, reference) in order and stops at the first one this person's role allows. For actions a Player, Coach or Parent can each do. */
export async function awardFirstEligible(userId: string, options: Array<[V1Source, string]>): Promise<V1Award> {
  let last: V1Award = { ok: false, skipped: 'role' };
  for (const [source, reference] of options) {
    last = await awardV1(userId, source, reference);
    if (last.skipped !== 'role') return last;
  }
  return last;
}

/** After a daily check-in, pays the 7-day or 30-day streak milestone when today completes one. `dates` are check-in days including today. */
export async function awardStreakMilestone(userId: string, dates: string[], today: string): Promise<V1Award | null> {
  const n = streakEndingOn(dates, today);
  const source = streakMilestoneFor(n);
  return source ? awardV1(userId, source, ref.milestone(source, n)) : null;
}
