// GET  /api/academy/iq → the player's finished bites, today's featured bite and any bites a coach has set
// POST /api/academy/iq → { action: 'complete', biteId, answer } marks a bite done and saves the ten-second check
//                        { action: 'assign', biteId, playerId, note? } lets a linked coach set a bite for a player

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { assignBite, completeBite, getIq } from '@/lib/academy/iq-service';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  return NextResponse.json(await getIq(user.id));
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const body = ((await readJson(req)) ?? {}) as Record<string, unknown>;

  if (body.action === 'complete') {
    const res = await completeBite(user.id, body.biteId, body.answer);
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  if (body.action === 'assign') {
    const res = await assignBite(user.id, body.playerId, body.biteId, body.note);
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  return fail('Unknown action.', 400);
}
