// POST /api/net-lab/sessions/:id/balls  { contentType }
//   -> { ballId, path, token, signedUrl }
// The phone or the browser uploads the clip straight to storage with the token,
// then calls POST /api/net-lab/balls/:id/analyse.

import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { fail, parseBody, unauthorized } from '@/lib/utils/http';
import { apiReply, prepareBall } from '@/lib/net-lab/service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const body = z.object({
  contentType: z.enum(['video/mp4', 'video/webm', 'video/quicktime']),
}).strict();

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  { const refused = await requireUploadConsent(req, user.id, ['netlab']); if (refused) return refused; }
  const { id } = await params;
  if (!UUID.test(id)) return fail('Session not found.', 404);
  const parsed = await parseBody(req, body, 'Use an mp4, webm or QuickTime clip.');
  if ('response' in parsed) return parsed.response;
  return apiReply(await prepareBall(supabase, user.id, id, parsed.data.contentType));
}
