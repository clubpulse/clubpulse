// GET/PUT /api/net-lab/contest/hand -> { hand: 'RHB' | 'LHB' }   The signed-in player's batting hand, used to draw their replays as a right or left hander.
// Behind NEXT_PUBLIC_NETLAB_CONTEST_ENABLED. Auth: cookie session (web) or Bearer token (phone). Reads and writes their own row through their own client, so RLS applies.
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { netLabContestEnabled } from '@/lib/flags';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { parseBody, unauthorized } from '@/lib/utils/http';

const bodySchema = z.object({ hand: z.enum(['RHB', 'LHB']) }).strict();

export async function GET(req: NextRequest) {
  if (!netLabContestEnabled()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { data } = await supabase.from('netlab_profiles').select('batting_hand').eq('user_id', user.id).maybeSingle();
  return NextResponse.json({ hand: data?.batting_hand === 'LHB' ? 'LHB' : 'RHB' }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PUT(req: NextRequest) {
  if (!netLabContestEnabled()) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const parsed = await parseBody(req, bodySchema, 'Choose right or left handed.');
  if ('response' in parsed) return parsed.response;
  const hand = parsed.data.hand;
  // The row may not exist yet: create the empty one (totals zero, as the policy requires), then set the hand
  const { data: existing } = await supabase.from('netlab_profiles').select('user_id').eq('user_id', user.id).maybeSingle();
  const { error } = existing
    ? await supabase.from('netlab_profiles').update({ batting_hand: hand }).eq('user_id', user.id)
    : await supabase.from('netlab_profiles').insert({ user_id: user.id, batting_hand: hand });
  if (error) return NextResponse.json({ error: 'Could not save that.' }, { status: 400 });
  return NextResponse.json({ hand });
}
