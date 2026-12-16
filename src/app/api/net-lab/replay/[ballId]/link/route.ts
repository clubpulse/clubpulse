// A fresh signed link to one ball's clip, for a replay that has been open longer than the link lives.
// Every check the replay page makes is made again (owner or linked coach, consent lock, junior DBS rule).
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { loadReplay } from '@/lib/net-lab/replay/server';
import { fail, unauthorized } from '@/lib/utils/http';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ ballId: string }> }) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { ballId } = await params;
  const res = await loadReplay(user.id, ballId);
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json({ url: res.data.clipUrl }, { headers: { 'Cache-Control': 'no-store' } });
}
