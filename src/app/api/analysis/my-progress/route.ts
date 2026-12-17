// GET /api/analysis/my-progress → ProgressReport
// The signed-in player's technique marks over time. Web renders the same summary on
// /coaching-history (My Progress). The phone calls this route.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { loadProgress } from '@/lib/analysis/session-server';

export async function GET(req: NextRequest) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const report = await loadProgress(supabase, user.id);
  if (!report) return NextResponse.json({ error: 'Could not load your sessions.' }, { status: 500 });
  return NextResponse.json(report);
}
