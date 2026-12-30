// Signed URLs for saved phase stills. Never public links. Access is checked by the caller.

import { createAdminClient } from '@/lib/supabase/admin';
import { STILL_KEYS, STILLS_BUCKET, phaseLabel, stillsOf, type StillKey } from './stills';

export type SignedStill = { key: StillKey; label: string; url: string };

export async function signedStillsFor(json: unknown, allow: boolean, seconds = 60 * 30): Promise<SignedStill[]> {
  if (!allow) return [];
  const saved = stillsOf(json);
  if (!saved) return [];
  const admin = createAdminClient();
  const out: SignedStill[] = [];
  for (const key of STILL_KEYS) {
    const path = saved[key];
    if (!path) continue;
    try {
      const { data } = await admin.storage.from(STILLS_BUCKET).createSignedUrl(path, seconds);
      if (data?.signedUrl) out.push({ key, label: phaseLabel(key, saved.contactKind), url: data.signedUrl });
    } catch { /* a missing still is left out */ }
  }
  return out;
}
