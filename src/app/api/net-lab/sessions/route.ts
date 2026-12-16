// GET  /api/net-lab/sessions          -> { sessions: SessionSummary[] }
// POST /api/net-lab/sessions          -> { session }
// Auth: cookie session (web) or Bearer token (phone).

import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { parseBody, unauthorized } from '@/lib/utils/http';
import { apiReply, createSession, listSessions } from '@/lib/net-lab/service';

const setup = z.object({
  overs: z.enum(['1', '3', '5', 'open']),
  handedness: z.enum(['RHB', 'LHB']),
  cameraEnd: z.enum(['bowler', 'batter']),
}).strict();

export async function GET(req: NextRequest) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  return apiReply(await listSessions(supabase, user.id));
}

export async function POST(req: NextRequest) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  { const refused = await requireUploadConsent(req, user.id, ['netlab']); if (refused) return refused; }
  const parsed = await parseBody(req, setup, 'Choose the overs, the batter and the camera end.');
  if ('response' in parsed) return parsed.response;
  return apiReply(await createSession(supabase, user.id, parsed.data));
}
