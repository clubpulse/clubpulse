// POST /api/net-lab/balls/:id/analyse
// Confirms the clip is in the private bucket, asks the ball and shot tracker, and stores
// the reading. Pending, processing, ready and manual all come back on the same ball shape.
// Call it again while the state is processing.

import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { NextRequest } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { fail, unauthorized } from '@/lib/utils/http';
import { analyseBall, apiReply } from '@/lib/net-lab/service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  { const refused = await requireUploadConsent(req, user.id, ['netlab']); if (refused) return refused; }
  const { id } = await params;
  if (!UUID.test(id)) return fail('Ball not found.', 404);
  return apiReply(await analyseBall(supabase, user.id, id));
}
