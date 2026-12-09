// The phone's way to add and change Career Innings seasons. Same two-step check as the Cricket CV on the website.
// GET    /api/community/seasons                                  → your seasons (with ids)
// POST   /api/community/seasons { id?, season, club, matches, runs, wickets, catches, stumpings, highestScore, bestBowling }
//                                                                → add one, or change yours when id is sent. A held word saves nothing.
// DELETE /api/community/seasons { id }                           → remove one of yours

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { communityOpen } from '@/lib/community/service';
import { deleteSeason, listSeasons, saveSeason } from '@/lib/community/player-card';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const r = await listSeasons(user.id);
  return r.success ? NextResponse.json({ seasons: r.data }) : fail(r.error);
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const r = await saveSeason(user.id, await readJson(req));
  return r.success ? NextResponse.json(r.data) : fail(r.error);
}

export async function DELETE(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const body = (await readJson(req)) as { id?: unknown } | null;
  const r = await deleteSeason(user.id, body?.id);
  return r.success ? NextResponse.json(r.data) : fail(r.error);
}
