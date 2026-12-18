// GET /api/analysis/sessions/:id → { session, balls, report }
// One session with every ball saved in it. "r-<id>" opens one older ball that never had a session.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { loadSession } from '@/lib/analysis/session-server';
import { unauthorized } from '@/lib/utils/http';

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const { id } = await params;
  const loaded = await loadSession(supabase, user.id, decodeURIComponent(id));
  if (!loaded || loaded.viewer !== 'player') return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
  return NextResponse.json({ session: loaded.session, balls: loaded.rows, report: loaded.session.report_json });
}
