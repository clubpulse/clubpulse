// Launch Scores rules (locked 1 December 2026). Each action pays at most once a day, there is no weekly cap, and the
// week resets on Monday. The season total is kept. Works for independent players too: no club is needed.
//
// Server-only for the award itself (service role). The rest is pure so it can be tested.
//
// Off until LAUNCH_SCORES_ENABLED=true AND the migration 20261202000001_launch_scores_rules.sql has been applied by
// Ishwar: with the flag off, every call site keeps the older award path.
import { createAdminClient } from '@/lib/supabase/admin';
import { ukToday } from '@/lib/utils/uk-date';
import { isLocked } from '@/lib/account/lock';

export type LaunchSource =
  | 'launch_checkin' | 'launch_lesson' | 'launch_drill' | 'launch_clip' | 'launch_improvement'
  | 'launch_signoff' | 'launch_feed_post' | 'launch_share_parent' | 'launch_referral' | 'launch_streak';

/** Points per action. */
export const LAUNCH_POINTS: Record<LaunchSource, number> = {
  launch_checkin: 5,
  launch_lesson: 10,
  launch_drill: 15,
  launch_clip: 20,
  launch_improvement: 40,
  launch_signoff: 25,
  launch_feed_post: 5,
  launch_share_parent: 5,
  launch_referral: 50,
  launch_streak: 25,
};

/** The label each action shows to the person. */
export const LAUNCH_LABELS: Record<LaunchSource, string> = {
  launch_checkin: 'Daily check-in',
  launch_lesson: 'Daily lesson',
  launch_drill: 'Daily training drill',
  launch_clip: 'Uploaded a clip',
  launch_improvement: 'Your clip shows improvement',
  launch_signoff: 'Coach sign-off',
  launch_feed_post: 'Posted on the Feed',
  launch_share_parent: 'Shared with a parent',
  launch_referral: 'A friend you invited is active',
  launch_streak: '7-day streak',
};

/** Actions an adult (18+) can earn, and those a junior can. The Feed post is adults only; sharing with a parent is juniors only. */
const ADULT_ONLY: LaunchSource[] = ['launch_feed_post'];
const JUNIOR_ONLY: LaunchSource[] = ['launch_share_parent'];

/** What a person can earn in a week without referrals: 7 x (5+10+15+20+40+25+5) + 25 for the streak = 865. */
export const WEEKLY_MAX_BEFORE_REFERRALS =
  7 * (LAUNCH_POINTS.launch_checkin + LAUNCH_POINTS.launch_lesson + LAUNCH_POINTS.launch_drill + LAUNCH_POINTS.launch_clip +
    LAUNCH_POINTS.launch_improvement + LAUNCH_POINTS.launch_signoff + LAUNCH_POINTS.launch_feed_post) + LAUNCH_POINTS.launch_streak;

export const launchScoresEnabled = (): boolean => process.env.LAUNCH_SCORES_ENABLED === 'true';

/** Whether this person may earn this action. Fails closed: an unknown age earns neither age-specific action. */
export function mayEarn(source: LaunchSource, age: { junior: boolean; adult: boolean }): boolean {
  if (ADULT_ONLY.includes(source)) return age.adult && !age.junior;
  if (JUNIOR_ONLY.includes(source)) return age.junior;
  return true;
}

/** Monday 00:00 UK-calendar week start for a date, as YYYY-MM-DD. */
export function weekStartOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** The season runs from 1 March. Assumption: set the real start in one place if the club year differs. */
export const SEASON_START_MONTH = 3;
export function seasonStartOf(day: string): string {
  const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7));
  return `${m >= SEASON_START_MONTH ? y : y - 1}-${String(SEASON_START_MONTH).padStart(2, '0')}-01`;
}

export type LedgerRow = { amount: number; day: string };
export type LaunchSummary = { weekly: number; season: number; personalBest: number; isPersonalBest: boolean };

/**
 * Weekly score (this Monday-to-Sunday week), the season total, and the best week so far. `isPersonalBest` is true when
 * this week beats every earlier week, so the flag shows on Home only once there is something to beat.
 */
export function summarise(rows: LedgerRow[], today: string): LaunchSummary {
  const thisWeek = weekStartOf(today);
  const season = seasonStartOf(today);
  const byWeek = new Map<string, number>();
  let seasonTotal = 0;
  for (const r of rows) {
    if (r.day >= season && r.day <= today) seasonTotal += r.amount;
    const w = weekStartOf(r.day);
    byWeek.set(w, (byWeek.get(w) ?? 0) + r.amount);
  }
  const weekly = byWeek.get(thisWeek) ?? 0;
  let before = 0;
  for (const [w, total] of byWeek) if (w !== thisWeek && total > before) before = total;
  return { weekly, season: seasonTotal, personalBest: Math.max(before, weekly), isPersonalBest: weekly > 0 && before > 0 && weekly > before };
}

/** The 7-day streak bonus is due on every seventh consecutive daily check-in. */
export function streakBonusDue(consecutiveCheckins: number): boolean {
  return consecutiveCheckins > 0 && consecutiveCheckins % 7 === 0;
}

export type LaunchAward = { ok: boolean; amount?: number; error?: string };

/** Friendly reasons for the errors `award_launch_scores` returns. */
export const LAUNCH_ERRORS: Record<string, string> = {
  already_awarded: 'You have already claimed this today.',
  unknown_source: 'This reward is not set up yet.',
  not_for_your_age: 'This reward is not available for your age.',
  account_locked: 'Your account is waiting for a parent to confirm.',
};

/**
 * Pays one launch action. `reference` makes it once-only: the day for the daily ones, the friend for a referral. The
 * database refuses a repeat. Never throws: a Scores failure must not break the action that earned it.
 */
export async function awardLaunch(userId: string, source: LaunchSource, reference: string = `day:${ukToday()}`, clubId: string | null = null): Promise<LaunchAward> {
  try {
    // A locked under-18 account cannot earn Scores until a parent consents
    if (await isLocked(userId)) return { ok: false, error: 'account_locked' };
    const { data, error } = await createAdminClient().rpc('award_launch_scores', { p_user_id: userId, p_source: source, p_reference: reference, p_club_id: clubId });
    if (error) return { ok: false, error: error.message };
    return data as LaunchAward;
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'failed' };
  }
}

/** This week, the season and the best week, from the ledger. Launch awards only. */
export async function launchSummaryFor(userId: string, today: string = ukToday()): Promise<LaunchSummary> {
  const { data } = await createAdminClient()
    .from('scores_ledger')
    .select('amount, created_at')
    .eq('user_id', userId)
    .like('source', 'launch_%')
    .gte('created_at', `${seasonStartOf(today)}T00:00:00Z`);
  return summarise(((data ?? []) as Array<{ amount: number; created_at: string }>).map((r) => ({ amount: r.amount, day: r.created_at.slice(0, 10) })), today);
}

/**
 * Of these people, those who must not appear on a public leaderboard: marked junior by a club, under 18 by date of
 * birth, or with no date of birth at all.
 */
export async function juniorsOrUnknown(admin: ReturnType<typeof createAdminClient>, clubId: string, userIds: string[]): Promise<Set<string>> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return new Set();
  const [{ data: members }, { data: profiles }] = await Promise.all([
    admin.from('club_members').select('user_id, is_junior').eq('club_id', clubId).in('user_id', ids),
    admin.from('profiles').select('id, date_of_birth').in('id', ids),
  ]);
  const out = new Set<string>();
  for (const m of (members ?? []) as Array<{ user_id: string; is_junior: boolean | null }>) if (m.is_junior === true) out.add(m.user_id);
  const adults = new Set<string>();
  const cutoff = new Date(); cutoff.setUTCFullYear(cutoff.getUTCFullYear() - 18);
  for (const p of (profiles ?? []) as Array<{ id: string; date_of_birth: string | null }>) {
    if (p.date_of_birth && p.date_of_birth <= cutoff.toISOString().slice(0, 10)) adults.add(p.id);
  }
  for (const id of ids) if (!adults.has(id)) out.add(id);
  return out;
}
