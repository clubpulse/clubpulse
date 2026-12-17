// POST /api/net-lab/contest/sessions/:id/balls -> { outcome, reason, confidence, totalRuns }
// Body: { ballIndex, story (the ball story JSON), source, accepted, replays }. The server makes the call itself.
// The write uses the service role. A signed-in user cannot insert a ball.
import { NextRequest, NextResponse } from 'next/server';
import { netLabContestEnabled } from '@/lib/flags';
import { ballSchema, recordBall } from '@/lib/net-lab/contest/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { parseBody, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  if (!netLabContestEnabled()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { id } = await ctx.params;
  const parsed = await parseBody(req, ballSchema, 'That ball could not be read.');
  if ('response' in parsed) return parsed.response;
  const res = await recordBall(createAdminClient(), user.id, id, parsed.data);
  return res.ok ? NextResponse.json(res.data) : NextResponse.json({ error: res.error }, { status: res.status });
}
