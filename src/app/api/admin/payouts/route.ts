// POST /api/admin/payouts { coachId } -> marks every Available ledger row for that coach as Paid (after the bank transfer).
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminContext } from '@/lib/auth/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!(await getAdminContext(user.id)).isPlatformAdmin) return fail('Forbidden', 403);
  const coachId = ((await readJson(req)) as { coachId?: unknown } | null)?.coachId;
  if (typeof coachId !== 'string') return fail('Choose a coach.', 400);
  const { data, error } = await createAdminClient().from('coach_payout_ledger').update({ state: 'paid', paid_at: new Date().toISOString() }).eq('coach_user_id', coachId).eq('state', 'available').select('amount_pence');
  if (error) return fail('Could not mark as paid.', 500);
  return NextResponse.json({ paid_pence: (data ?? []).reduce((n, r) => n + r.amount_pence, 0) });
}
