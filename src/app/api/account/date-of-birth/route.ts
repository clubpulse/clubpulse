// POST /api/account/date-of-birth { dob, guardianEmail? }
// Saves the caller's date of birth once. Under 18 needs guardianEmail (not their own) in the same request. Not behind the account lock: a person with no date of birth
// uses this to unlock themselves. The website uses the saveDateOfBirth server action, which calls the same writer.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { saveDateOfBirthFor } from '@/lib/actions/date-of-birth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const body = (await readJson(req)) as { dob?: unknown; guardianEmail?: unknown } | null;
  const result = await saveDateOfBirthFor(user.id, body?.dob, body?.guardianEmail, user.email);
  if (!result.success) return fail(result.error);
  return NextResponse.json({ ok: true });
}
