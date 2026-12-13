// GET  /api/upload-consent?surface=analyse → { roles, junior, consentId }  (what the gate needs to show)
// POST /api/upload-consent { role, surface, checkboxes } → { consentId, expiresAt }, or 400 if any box is missing or false

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { isUploadSurface } from '@/lib/safeguarding/upload-consent';
import { currentConsent, eligibleRoles, recordUploadConsent } from '@/lib/safeguarding/upload-consent-server';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const surface = req.nextUrl.searchParams.get('surface');
  if (!isUploadSurface(surface)) return fail('Unknown upload type.', 400);
  const [{ roles, junior }, current] = await Promise.all([eligibleRoles(user.id), currentConsent(user.id, surface)]);
  return NextResponse.json({ roles, junior, consentId: current?.consentId ?? null, expiresAt: current?.expiresAt ?? null });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const body = (await readJson(req)) as { role?: unknown; surface?: unknown; checkboxes?: unknown } | null;
  if (!body || typeof body !== 'object') return fail('Send the role, the upload type and the boxes you ticked.', 400);
  const res = await recordUploadConsent(user.id, body);
  if (!res.ok) return NextResponse.json({ error: res.error, missing: res.missing }, { status: res.status });
  return NextResponse.json({ consentId: res.consentId, expiresAt: res.expiresAt });
}
