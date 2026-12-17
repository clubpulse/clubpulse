// POST /api/net-lab/contest/sessions/:id/finish -> the end card (winner, runs per ball, dot %, boundaries, wickets, points)
// Adds the points to both players' profiles once. The write uses the service role; a finished session cannot be reopened.
import { NextRequest, NextResponse } from 'next/server';
import { netLabContestEnabled } from '@/lib/flags';
import { finishContestSession } from '@/lib/net-lab/contest/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!netLabContestEnabled()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const res = await finishContestSession(createAdminClient(), user.id, id);
  return res.ok ? NextResponse.json(res.data) : NextResponse.json({ error: res.error }, { status: res.status });
}
