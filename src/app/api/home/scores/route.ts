// GET /api/home/scores → the Scores screen: this week, best week, season, and what each action is worth.
// Juniors see the share-with-parent action, adults see the Feed post; nobody sees the other's.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor, refuseIfLocked } from '@/lib/account/lock';
import { LAUNCH_LABELS, LAUNCH_POINTS, WEEKLY_MAX_BEFORE_REFERRALS, launchSummaryFor, mayEarn, type LaunchSource } from '@/lib/scores/launch';
import { unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const state = await accountLockFor(createAdminClient(), user.id).catch(() => null);
  const junior = state?.junior ?? false;
  const summary = await launchSummaryFor(user.id).catch(() => ({ weekly: 0, season: 0, personalBest: 0, isPersonalBest: false }));
  const table = (Object.keys(LAUNCH_POINTS) as LaunchSource[])
    .filter((s) => mayEarn(s, { junior, adult: !junior && state?.reason !== 'needs_dob' }))
    .map((s) => ({ key: s, label: LAUNCH_LABELS[s], points: LAUNCH_POINTS[s] }));
  return NextResponse.json({ ...summary, best: summary.personalBest, table, weeklyMax: WEEKLY_MAX_BEFORE_REFERRALS, resets: 'Monday' });
}
