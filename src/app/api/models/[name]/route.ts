// GET /api/models/rtmpose-m | /api/models/rtmdet-person
// Sends a signed-in person to the model file the Analyse page runs in their browser. The files live in private storage or on a CDN (see lib/models/rtm-models.ts),
// never in git. The redirect itself is not cached, the file behind it is kept by the browser's cache.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { isRtmModelName, rtmModelLink } from '@/lib/models/rtm-models';
import { fail, unauthorized } from '@/lib/utils/http';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { name } = await params;
  if (!isRtmModelName(name)) return fail('Model not found.', 404);
  const url = await rtmModelLink(name);
  if (!url) return fail('The model is not available yet.', 404);
  return NextResponse.redirect(url, { status: 302, headers: { 'Cache-Control': 'no-store' } });
}
