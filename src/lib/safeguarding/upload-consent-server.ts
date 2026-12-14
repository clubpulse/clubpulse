// Server-only. Records an upload consent and checks one on every upload and analysis request.
// The browser's tick boxes are never trusted: a request is allowed only when it carries the id of a
// recent consent row that belongs to the signed-in user, was made for this kind of upload, and has
// every box of its role ticked.

import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAudience } from '@/lib/nav/audience';
import { holdsRole } from '@/lib/nav/role-pages';
import {
  CONSENT_HEADER, CONSENT_VERSION, acceptedMap, isConsentId, isFresh, isUploadSurface, isUploaderRole, missingBoxes,
  CONSENT_TTL_MS, type UploadSurface, type UploaderRole,
} from '@/lib/safeguarding/upload-consent';

export const CONSENT_REQUIRED = { error: 'Please complete the upload consent first.', code: 'upload_consent_required' } as const;

/** The roles this person may upload as. A junior account has none: a parent or guardian uploads for them. */
export async function eligibleRoles(userId: string): Promise<{ roles: UploaderRole[]; junior: boolean }> {
  const audience = await getAudience(userId);
  if (audience.junior) return { roles: [], junior: true };
  const roles: UploaderRole[] = [];
  if (holdsRole(audience, 'parent')) roles.push('parent');
  if (holdsRole(audience, 'coach')) roles.push('coach');
  if (audience.admin) roles.push('club_admin');
  if (holdsRole(audience, 'player')) roles.push('player');
  return { roles, junior: false };
}

export type RecordResult = { ok: true; consentId: string; expiresAt: string } | { ok: false; status: number; error: string; missing?: string[] };

export async function recordUploadConsent(userId: string, input: { role?: unknown; surface?: unknown; checkboxes?: unknown }): Promise<RecordResult> {
  if (!isUploaderRole(input.role)) return { ok: false, status: 400, error: 'Choose who is uploading.' };
  if (!isUploadSurface(input.surface)) return { ok: false, status: 400, error: 'Unknown upload type.' };
  const missing = missingBoxes(input.role, input.checkboxes);
  if (missing.length) return { ok: false, status: 400, error: 'Every box must be ticked before you can upload.', missing };

  const { roles, junior } = await eligibleRoles(userId);
  if (junior) return { ok: false, status: 403, error: 'Please ask your parent or guardian to upload this clip for you.' };
  if (!roles.includes(input.role)) return { ok: false, status: 403, error: 'That role is not on your account.' };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('upload_consents')
    .insert({ user_id: userId, uploader_role: input.role, upload_surface: input.surface, consent_version: CONSENT_VERSION, checkboxes_accepted: acceptedMap(input.role) })
    .select('id, created_at')
    .single();
  if (error || !data) return { ok: false, status: 500, error: 'Could not record your consent. Please try again.' };
  return { ok: true, consentId: data.id as string, expiresAt: new Date(Date.parse(data.created_at as string) + CONSENT_TTL_MS).toISOString() };
}

/** The newest still-valid consent for this person and surface, so the gate need not ask twice within the hour. */
export async function currentConsent(userId: string, surface: UploadSurface): Promise<{ consentId: string; expiresAt: string } | null> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - CONSENT_TTL_MS).toISOString();
  const { data } = await admin
    .from('upload_consents').select('id, created_at, uploader_role, checkboxes_accepted, consent_version')
    .eq('user_id', userId).eq('upload_surface', surface).eq('consent_version', CONSENT_VERSION).gte('created_at', since)
    .order('created_at', { ascending: false }).limit(5);
  const row = (data ?? []).find((r) => isUploaderRole(r.uploader_role) && missingBoxes(r.uploader_role, r.checkboxes_accepted).length === 0);
  return row ? { consentId: row.id as string, expiresAt: new Date(Date.parse(row.created_at as string) + CONSENT_TTL_MS).toISOString() } : null;
}

/** Null when the request may go ahead, otherwise the 403 to send back. */
export async function requireUploadConsent(req: Request, userId: string, surfaces: UploadSurface[]): Promise<NextResponse | null> {
  const refuse = () => NextResponse.json(CONSENT_REQUIRED, { status: 403 });
  const id = req.headers.get(CONSENT_HEADER);
  if (!isConsentId(id)) return refuse();
  const admin = createAdminClient();
  const { data } = await admin
    .from('upload_consents').select('user_id, uploader_role, upload_surface, consent_version, checkboxes_accepted, created_at')
    .eq('id', id).maybeSingle();
  if (!data || data.user_id !== userId) return refuse();
  if (data.consent_version !== CONSENT_VERSION || !surfaces.includes(data.upload_surface as UploadSurface)) return refuse();
  if (!isFresh(data.created_at as string) || !isUploaderRole(data.uploader_role)) return refuse();
  if (missingBoxes(data.uploader_role, data.checkboxes_accepted).length) return refuse();
  // The row is not enough on its own: a junior, or someone without that role, cannot use a consent
  // even if a row exists. Recording one still happens only on the server.
  const { roles, junior } = await eligibleRoles(userId);
  if (junior || !roles.includes(data.uploader_role)) return refuse();
  return null;
}
