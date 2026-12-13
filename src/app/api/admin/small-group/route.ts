// POST /api/admin/small-group { action, ... }   SHIFTUP Admin only.
//   create { title, description, venue, startsAt, pricePence, minPlayers, maxPlayers }
//   publish | complete | cancel { sessionId }      assign { sessionId, coachId, payoutPence }
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { getAdminContext } from '@/lib/auth/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { assignCoach, cancelAndRefund, completeSession, createSession, parseSessionInput, publishSession } from '@/lib/payments/small-group';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!(await getAdminContext(user.id)).isPlatformAdmin) return fail('Forbidden', 403);
  const b = (await readJson(req)) as Record<string, unknown> | null;
  const sessionId = typeof b?.sessionId === 'string' ? b.sessionId : '';
  let res;
  switch (b?.action) {
    case 'create': {
      const p = parseSessionInput(b);
      if (!p.ok) return fail(p.error, 400);
      const id = await createSession(user.id, p.value);
      return id ? NextResponse.json({ id }) : fail('Could not create the session.', 500);
    }
    case 'publish': res = await publishSession(sessionId); break;
    case 'complete': res = await completeSession(sessionId); break;
    case 'cancel': res = await cancelAndRefund(sessionId); break;
    case 'assign': res = await assignCoach(sessionId, String(b.coachId ?? ''), Math.round(Number(b.payoutPence))); break;
    default: return fail('Unknown action.', 400);
  }
  return res.ok ? NextResponse.json({ ok: true, message: res.message }) : fail(res.error, res.status);
}
