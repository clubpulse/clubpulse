// Best-effort save of the three phase stills after a batting analysis. A failed upload never blocks the analysis.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { unauthorized } from '@/lib/utils/http';
import { STILLS_BUCKET, stillPath } from '@/lib/reports/stills';

const KEYS = ['stance', 'lift', 'contact'] as const;

function jpegFromDataUrl(value: unknown): Buffer | null {
  if (typeof value !== 'string') return null;
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!m) return null;
  const buf = Buffer.from(m[1], 'base64');
  if (buf.length < 32 || buf.length > 400_000) return null;
  return buf;
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  { const refused = await requireUploadConsent(req, user.id); if (refused) return refused; }

  const body = await req.json().catch(() => null) as { analysisId?: string; contactKind?: string; stance?: string; lift?: string; contact?: string } | null;
  if (!body?.analysisId) return NextResponse.json({ error: 'Missing analysis.' }, { status: 400 });

  const admin = createAdminClient();
  const { data: row } = await admin.from('analysis_results').select('id, user_id, result_json').eq('id', body.analysisId).eq('user_id', user.id).maybeSingle();
  if (!row) return NextResponse.json({ error: 'That analysis was not found.' }, { status: 404 });

  const saved: Record<string, string | null> = { stance: null, lift: null, contact: null, contactKind: body.contactKind === 'ball' ? 'ball' : 'estimated' };
  try {
    for (const key of KEYS) {
      const jpeg = jpegFromDataUrl(body[key]);
      if (!jpeg) continue;
      const path = stillPath(user.id, body.analysisId, key);
      const { error } = await admin.storage.from(STILLS_BUCKET).upload(path, jpeg, { contentType: 'image/jpeg', upsert: true });
      if (!error) saved[key] = path;
    }
    const json = row.result_json && typeof row.result_json === 'object' ? { ...(row.result_json as object), stills: saved } : { stills: saved };
    await admin.from('analysis_results').update({ result_json: json }).eq('id', body.analysisId).eq('user_id', user.id);
  } catch {
    return NextResponse.json({ saved: false });
  }
  return NextResponse.json({ saved: true, stills: saved });
}
