// POST /api/safeguarding/report { category, description, child? } → a concern, from a parent or a coach (or any member),
// to the club's safeguarding queue. Someone with no club is told who looks after safeguarding instead.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { SHIFTUP_SAFEGUARDING } from '@/lib/account/lock';
import { cleanConcern, isIncidentCategory, severityFor } from '@/lib/launch/rules';
import { isUuid } from '@/lib/mobile/club-data';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const body = (await readJson(req)) as { category?: unknown; description?: unknown; child?: unknown } | null;
  if (!body || !isIncidentCategory(body.category)) return fail('Choose what this is about.', 400);
  const text = cleanConcern(body.description);
  if (!text.ok) return fail(text.error, 400);

  const admin = createAdminClient();
  // A child is only named if they are this person's own
  let childId: string | null = null;
  if (body.child != null) {
    if (typeof body.child !== 'string' || !isUuid(body.child)) return fail('Child not found', 404);
    const { data: link } = await admin.from('parent_child_links').select('id').eq('parent_id', user.id).eq('child_id', body.child).maybeSingle();
    if (!link) return fail('Child not found', 404);
    childId = body.child;
  }

  const { data: member } = await admin.from('club_members').select('club_id').eq('user_id', user.id).eq('is_active', true).limit(1);
  const clubId = ((member ?? []) as Array<{ club_id: string }>)[0]?.club_id;
  if (!clubId) {
    return NextResponse.json({ error: `You are not linked to a club, so please contact ${SHIFTUP_SAFEGUARDING.organisation}: ${SHIFTUP_SAFEGUARDING.lead} (lead) or ${SHIFTUP_SAFEGUARDING.deputy} (deputy). If a child is in immediate danger, call 999.`, noClub: true }, { status: 409 });
  }

  const { error } = await admin.from('safeguarding_incidents').insert({
    club_id: clubId, child_id: childId, reported_by: user.id, severity: severityFor(body.category), category: body.category, description: text.text,
  });
  if (error) return fail('Could not send that just now. If a child is in immediate danger, call 999.', 500);
  return NextResponse.json({ ok: true });
}
