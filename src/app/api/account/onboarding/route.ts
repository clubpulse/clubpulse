// GET  /api/account/onboarding -> { needed } whether this Google or Apple account still has to do onboarding
// POST /api/account/onboarding { roles, dateOfBirth, guardianEmail? }
// The step after a first Google or Apple sign-in: the person's roles and a date of birth they type in themselves.
// Under 18s must give a parent or guardian email, and the same guardian confirmation as an email sign-up is sent.
// Not behind the account lock: someone with no date of birth uses this to get out of it. The website and the
// phone app both call it (cookie or Bearer token, see getRequestAuth).

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { completeSocialOnboarding, needsSocialOnboarding } from '@/lib/auth/social';
import { ensureProfileAndRoles } from '@/lib/auth/onboarding';
import { isSocialOnly } from '@/lib/auth/social-identity';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  // Email accounts collected a date of birth at sign-up, so only Google and Apple accounts are ever asked
  if (!isSocialOnly(user)) return NextResponse.json({ needed: false });
  try { await ensureProfileAndRoles(user); }
  catch (e) { return fail(e instanceof Error ? e.message : 'Could not create your profile.', 500); }
  try { return NextResponse.json({ needed: await needsSocialOnboarding(user.id) }); }
  catch { return fail('Could not check your account.', 500); }
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const body = (await readJson(req)) as { roles?: unknown; dateOfBirth?: unknown; guardianEmail?: unknown } | null;
  const result = await completeSocialOnboarding(user, {
    roles: body?.roles,
    dateOfBirth: body?.dateOfBirth,
    guardianEmail: body?.guardianEmail,
  });
  if (!result.success) return fail(result.error);
  return NextResponse.json({ ok: true, guardianEmailSent: result.guardianEmailSent });
}
