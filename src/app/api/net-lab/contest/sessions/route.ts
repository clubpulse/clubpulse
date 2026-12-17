// POST /api/net-lab/contest/sessions -> { id }   Start a bowler vs batter session with the field the bowler set.
// Behind NEXT_PUBLIC_NETLAB_CONTEST_ENABLED. Auth: cookie session (web) or Bearer token (phone).
// The write uses the service role. Signed-in users cannot insert contest rows; the server checks the opponent.
import { NextRequest, NextResponse } from 'next/server';
import { netLabContestEnabled } from '@/lib/flags';
import { createContestSession, createSchema } from '@/lib/net-lab/contest/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { parseBody, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  if (!netLabContestEnabled()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const parsed = await parseBody(req, createSchema, 'Choose an opponent, your role, 6, 12 or 18 balls, and set the field.');
  if ('response' in parsed) return parsed.response;
  const made = await createContestSession(createAdminClient(), user.id, parsed.data);
  return made.ok ? NextResponse.json(made.data) : NextResponse.json({ error: made.error }, { status: made.status });
}
