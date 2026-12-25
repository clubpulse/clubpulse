// GET /api/home/scores → the Scores screen: spendable wallet balance, this week, best week, season, and what each action is worth.
// Juniors see the share-with-parent action, adults see the Feed post; nobody sees the other's.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { launchScoresScreenFor } from '@/lib/scores/launch-screen';
import { unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  return NextResponse.json(await launchScoresScreenFor(user.id, supabase));
}
