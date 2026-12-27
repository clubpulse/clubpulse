// The Scores screen payload: weekly earnings, the spendable wallet balance, and what each action is worth.
// Juniors see the share-with-parent action, adults see the Feed post; nobody sees the other's.

import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { fetchWallet } from '@/lib/profile/service';
import { totalBalance } from '@/lib/types/scores';
import { V1_RULES, mayEarnV1, type V1Source } from '@/lib/scores/v1';
import { onlyClubAdmin, rolesOf } from '@/lib/scores/eligibility';
import { LAUNCH_LABELS, LAUNCH_POINTS, WEEKLY_MAX_BEFORE_REFERRALS, launchSummaryFor, mayEarn, type LaunchSource } from '@/lib/scores/launch';

export type LaunchScoresRow = { key: string; label: string; points: number };

export type LaunchScoresScreen = {
  weekly: number;
  best: number;
  season: number;
  isPersonalBest: boolean;
  weeklyMax: number;
  resets: string;
  /** Spendable wallet total (flexi + reward). Distinct from this week's earnings. */
  balance: number;
  table: LaunchScoresRow[];
  /** What this person can earn now (Scores V1): role-based, once for each real event, no weekly limit. */
  earn: LaunchScoresRow[];
  /** False for a Club Admin-only account: it does not earn Scores. */
  canEarn: boolean;
};

export async function launchScoresScreenFor(userId: string, supabase: SupabaseClient): Promise<LaunchScoresScreen> {
  const state = await accountLockFor(createAdminClient(), userId).catch(() => null);
  const junior = state?.junior ?? false;
  const roles = await rolesOf(createAdminClient(), userId).catch(() => [] as string[]);
  const canEarn = !onlyClubAdmin(roles);
  const earn: LaunchScoresRow[] = canEarn && !junior
    ? (Object.keys(V1_RULES) as V1Source[]).filter((s) => mayEarnV1(s, roles)).map((s) => ({ key: s, label: V1_RULES[s].label, points: V1_RULES[s].amount }))
    : [];
  const [summary, wallet] = await Promise.all([
    launchSummaryFor(userId).catch(() => ({ weekly: 0, season: 0, personalBest: 0, isPersonalBest: false })),
    fetchWallet(supabase, userId).catch(() => ({ success: false as const, error: '' })),
  ]);
  const table = (Object.keys(LAUNCH_POINTS) as LaunchSource[])
    .filter((s) => mayEarn(s, { junior, adult: !junior && state?.reason !== 'needs_dob' }))
    .map((s) => ({ key: s, label: LAUNCH_LABELS[s], points: LAUNCH_POINTS[s] }));
  return {
    weekly: summary.weekly,
    best: summary.personalBest,
    season: summary.season,
    isPersonalBest: summary.isPersonalBest,
    weeklyMax: WEEKLY_MAX_BEFORE_REFERRALS,
    resets: 'Monday',
    balance: totalBalance(wallet.success ? wallet.data : null),
    table,
    earn,
    canEarn,
  };
}
