// POST /api/club/members { clubId, userId, action: 'approve' | 'remove' }   (club admin only)
// One tap to approve a pending member, or remove one. Removing ends the 20% saving at once.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { isClubAdmin } from '@/lib/auth/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const b = (await readJson(req)) as { clubId?: unknown; userId?: unknown; action?: unknown } | null;
  if (typeof b?.clubId !== 'string' || typeof b.userId !== 'string' || (b.action !== 'approve' && b.action !== 'remove')) return fail('Check the details and try again.', 400);
  if (!(await isClubAdmin(user.id, b.clubId))) return fail('Forbidden', 403);
  const patch = b.action === 'approve' ? { status: 'verified', verified_via: 'admin_approval', verified_at: new Date().toISOString(), verified_by: user.id } : { status: 'removed' };
  const { error } = await createAdminClient().from('club_memberships').update(patch).eq('club_id', b.clubId).eq('user_id', b.userId);
  if (error) return fail('Could not update the member.', 500);
  return NextResponse.json({ ok: true });
}
