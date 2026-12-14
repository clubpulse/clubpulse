// POST /api/club/join { code? , token? , clubId? }
//   code or token: the member is verified at once (join code or invite link). A removed member stays removed.
//   clubId alone: a request, which stays pending until a club admin approves it.
// The 20% saving only reads club_memberships.status = 'verified'.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { grantVerifiedMembership, membershipStatus } from '@/lib/club/join';

const REMOVED = 'This club has removed you, so this link or code cannot put you back. Ask a club admin if you should rejoin.';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const b = (await readJson(req)) as { code?: unknown; token?: unknown; clubId?: unknown } | null;
  const admin = createAdminClient();

  let clubId: string | null = null;
  let via: 'join_code' | 'invite_link' | null = null;
  if (typeof b?.code === 'string' && b.code.trim()) {
    const { data } = await admin.from('clubs').select('id').eq('join_code', b.code.trim().toUpperCase()).maybeSingle();
    clubId = data?.id ?? null; via = 'join_code';
  } else if (typeof b?.token === 'string' && b.token.trim()) {
    const { data } = await admin.from('clubs').select('id').eq('invite_token', b.token.trim()).maybeSingle();
    clubId = data?.id ?? null; via = 'invite_link';
  } else if (typeof b?.clubId === 'string') {
    const status = await membershipStatus(admin, b.clubId, user.id);
    if (status === 'removed') return fail(REMOVED, 403);
    if (status === 'verified') return NextResponse.json({ status: 'verified' });
    const { error } = await admin.from('club_memberships').upsert({ club_id: b.clubId, user_id: user.id, status: 'pending' }, { onConflict: 'club_id,user_id', ignoreDuplicates: true });
    if (error) return fail('Could not send your request.', 400);
    return NextResponse.json({ status: 'pending' });
  }
  if (!clubId || !via) return fail('That code or link is not valid. Ask your club for a new one.', 400);
  const result = await grantVerifiedMembership(admin, clubId, user.id, via);
  if (result === 'removed') return fail(REMOVED, 403);
  if (result !== 'verified') return fail('Could not join the club.', 500);
  return NextResponse.json({ status: 'verified' });
}
