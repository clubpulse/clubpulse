// POST /api/home/consent { child, action: 'pause' | 'withdraw' | 'resume' } → a parent's decision for a linked child.
// Written to the consent trail as general participation. The account lock reads the latest entry, so it takes effect at once.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getJuniorForParent, isUuid } from '@/lib/mobile/club-data';
import { consentRecord, isConsentChoice } from '@/lib/launch/rules';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const body = (await readJson(req)) as { child?: unknown; action?: unknown } | null;
  if (!body || typeof body.child !== 'string' || !isUuid(body.child) || !isConsentChoice(body.action)) return fail('Choose a child and pause, withdraw or resume.', 400);

  // The same answer whether the child does not exist or is not theirs
  if (!(await getJuniorForParent(user.id, body.child))) return fail('Child not found', 404);

  const rec = consentRecord(body.action);
  const { error } = await createAdminClient().from('consent_records').insert({
    child_id: body.child, parent_id: user.id, consent_type: 'general_participation', action: rec.action, notes: rec.notes,
  });
  if (error) return fail('Could not save that just now.', 500);
  return NextResponse.json({ ok: true, state: body.action === 'resume' ? 'active' : body.action === 'pause' ? 'paused' : 'withdrawn' });
}
