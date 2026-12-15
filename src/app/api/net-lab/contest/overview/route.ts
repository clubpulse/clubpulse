// GET /api/net-lab/contest/overview -> { data: NetLabProfileData | null }   The signed-in player's Net Lab home and profile numbers.
// Behind NEXT_PUBLIC_NETLAB_CONTEST_ENABLED. Auth: cookie session (web) or Bearer token (phone). Reads through the caller's own client, so RLS applies.
import { NextRequest, NextResponse } from 'next/server';
import { netLabContestEnabled } from '@/lib/flags';
import { loadOverview } from '@/lib/net-lab/contest/overview';
import { opponentNames } from '@/lib/net-lab/contest/overview-names';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  if (!netLabContestEnabled()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const data = await loadOverview(supabase, user.id, opponentNames);
  return NextResponse.json({ data }, { headers: { 'Cache-Control': 'private, no-store' } });
}
