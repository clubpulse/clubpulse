// POST /api/admin/dbs { id, status: 'valid' | 'rejected' | 'pending' }   SHIFTUP Admin only.
// Verifies or rejects a DBS check in the Safeguarding & DBS Verification Queue. Only valid checks let a coach
// take bookings, answer parents or message juniors through the parent.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminContext } from '@/lib/auth/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!(await getAdminContext(user.id)).isPlatformAdmin) return fail('Forbidden', 403);
  const b = (await readJson(req)) as { id?: unknown; status?: unknown } | null;
  if (typeof b?.id !== 'string' || !['valid', 'rejected', 'pending'].includes(String(b.status))) return fail('Invalid request.', 400);
  const patch = b.status === 'valid' ? { status: 'valid', verified_by: user.id, verified_at: new Date().toISOString() } : { status: b.status, verified_by: null, verified_at: null };
  const { error } = await createAdminClient().from('dbs_checks').update(patch).eq('id', b.id);
  return error ? fail('Could not update that check.', 500) : NextResponse.json({ ok: true });
}
