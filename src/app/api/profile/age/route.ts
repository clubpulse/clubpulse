// GET  /api/profile/age → { age, band, source }   (age is null until it has been asked)
// POST /api/profile/age { age } → the same, after saving whole years. Refused if the account has a date of birth.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { getAgeInfo, saveAgeYears } from '@/lib/academy-v1/age';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  return NextResponse.json(await getAgeInfo(user.id));
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const body = (await readJson(req)) as { age?: unknown } | null;
  const res = await saveAgeYears(user.id, body?.age);
  return res.ok ? NextResponse.json(res.info) : fail(res.error, res.status);
}
