// GET  /api/onboarding → { completed, answers, fullName, hasDateOfBirth, junior, clubJunior, roles, hand }
// POST /api/onboarding { answers } → { ok: true } once saved and setup is marked finished, or 400
// Auth: Bearer access token (Expo) or cookie session (web). The date of birth is saved by its own action, never here.
// Finishing without one is refused. Coach and club official are not written onto user_roles.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { completeOnboarding, getOnboardingState } from '@/lib/onboarding/server';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  return NextResponse.json(await getOnboardingState(user.id), { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const body = (await readJson(req)) as { answers?: unknown } | null;
  if (!body || typeof body !== 'object') return fail('Send your answers.', 400);
  const res = await completeOnboarding(user.id, body.answers);
  return res.ok ? NextResponse.json({ ok: true }) : fail(res.error, res.status);
}
