// Parent or guardian consent for filming, players under 13 only.
// GET    → { needed, given }
// POST   { guardianName, guardianContact, method } → stores the consent once
// DELETE → revokes it (the next film asks again)
import { refuseIfLocked } from '@/lib/account/lock';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { isUnder13, needsGuardianConsent } from '@/lib/academy-v1/rules';
import { hasActiveConsent } from '@/lib/academy-v1/server';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const [age, given] = await Promise.all([getAgeInfo(user.id), hasActiveConsent(user.id)]);
  return NextResponse.json({ needed: needsGuardianConsent(age.age, given), given });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const age = (await getAgeInfo(user.id)).age;
  if (!isUnder13(age)) return fail('A grown-up\'s consent is only needed under 13.', 400);
  const body = (await readJson(req)) as { guardianName?: unknown; guardianContact?: unknown; method?: unknown } | null;
  const name = typeof body?.guardianName === 'string' ? body.guardianName.trim() : '';
  const contact = typeof body?.guardianContact === 'string' ? body.guardianContact.trim() : '';
  const method = body?.method === 'parent_account' ? 'parent_account' : 'on_device';
  if (name.length < 2 || name.length > 120) return fail('Enter the grown-up\'s name.', 400);
  if (contact.length < 3 || contact.length > 200) return fail('Enter an email or phone number for the grown-up.', 400);
  if (await hasActiveConsent(user.id)) return NextResponse.json({ needed: false, given: true });
  const { error } = await createAdminClient().from('junior_film_consents').insert({ player_id: user.id, guardian_name: name, guardian_contact: contact, method });
  if (error) return fail('Could not save that. Please try again.', 500);
  return NextResponse.json({ needed: false, given: true });
}

export async function DELETE(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const { error } = await createAdminClient().from('junior_film_consents').update({ revoked_at: new Date().toISOString() }).eq('player_id', user.id).is('revoked_at', null);
  if (error) return fail('Could not save that. Please try again.', 500);
  return NextResponse.json({ needed: isUnder13((await getAgeInfo(user.id)).age), given: false });
}
