// GET /api/community/profile?id=<user> → a Player Card (your own when id is left out), with Career Innings
// PUT /api/community/profile { headline, about, lookingFor, openToClub, standard, availability, primaryRole, battingStyle, bowlingStyle, clubsPlayedFor } → save your own Player Card

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { communityOpen } from '@/lib/community/service';
import { getPlayerCard, savePlayerCard } from '@/lib/community/player-card';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const result = await getPlayerCard(user.id, req.nextUrl.searchParams.get('id') ?? user.id);
  return result.success ? NextResponse.json(result.data) : fail(result.error);
}

export async function PUT(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const result = await savePlayerCard(user.id, await readJson(req));
  return result.success ? NextResponse.json(result.data) : fail(result.error);
}
