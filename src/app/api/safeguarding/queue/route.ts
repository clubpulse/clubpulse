// The club admin's safeguarding queue.
//   GET   /api/safeguarding/queue            → open concerns in the admin's clubs, newest first
//   PATCH /api/safeguarding/queue { id, status } → move one along (under review, escalated, resolved, closed)
// Club admins only. Nothing here is shown to anyone else.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminClubIds, isUuid } from '@/lib/mobile/club-data';
import { isClosedStatus, isQueueStatus } from '@/lib/launch/rules';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const clubs = await getAdminClubIds(user.id);
  if (!clubs.length) return fail('This is for club admins.', 403);

  const { data } = await createAdminClient().from('safeguarding_incidents')
    .select('id, category, severity, status, description, created_at, child_id')
    .in('club_id', clubs).in('status', ['reported', 'under_review', 'escalated']).order('created_at', { ascending: false }).limit(100);
  return NextResponse.json({ incidents: data ?? [] });
}

export async function PATCH(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const clubs = await getAdminClubIds(user.id);
  if (!clubs.length) return fail('This is for club admins.', 403);
  const body = (await readJson(req)) as { id?: unknown; status?: unknown } | null;
  if (!body || typeof body.id !== 'string' || !isUuid(body.id) || !isQueueStatus(body.status)) return fail('Choose a concern and a status.', 400);

  const admin = createAdminClient();
  // Only a concern in one of this admin's own clubs
  const { data: row } = await admin.from('safeguarding_incidents').select('id').eq('id', body.id).in('club_id', clubs).maybeSingle();
  if (!row) return fail('Concern not found', 404);
  const { error } = await admin.from('safeguarding_incidents').update({
    status: body.status, resolved_at: isClosedStatus(body.status) ? new Date().toISOString() : null, assigned_to: user.id, updated_at: new Date().toISOString(),
  }).eq('id', body.id);
  if (error) return fail('Could not save that just now.', 500);
  return NextResponse.json({ ok: true });
}
