// POST /api/home/share-parent → a junior shares their week with their parent instead of posting in Community.
// Pays the once-a-day "Shared with a parent" Scores (juniors only). Adults get a refusal: for them it is the Feed.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor, underEighteenLockEnabled } from '@/lib/account/lock';
import { awardLaunch, LAUNCH_ERRORS, launchScoresEnabled } from '@/lib/scores/launch';
import { unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();

  const state = await accountLockFor(createAdminClient(), user.id).catch(() => null);
  if (!state?.junior) return NextResponse.json({ error: 'This is for under-18s. Adults share in the Feed.' }, { status: 403 });
  // A locked account waits for its parent first
  if (underEighteenLockEnabled() && state.locked) return NextResponse.json({ error: state.message ?? LAUNCH_ERRORS.account_locked }, { status: 403 });

  // With launch Scores off the share still counts as done, it just pays nothing
  if (!launchScoresEnabled()) return NextResponse.json({ ok: true, amount: 0 });
  const award = await awardLaunch(user.id, 'launch_share_parent');
  if (!award.ok && award.error !== 'already_awarded') return NextResponse.json({ error: LAUNCH_ERRORS[award.error ?? ''] ?? 'Could not share just now.' }, { status: 400 });
  return NextResponse.json({ ok: true, amount: award.ok ? award.amount ?? 0 : 0, already: award.error === 'already_awarded' });
}
