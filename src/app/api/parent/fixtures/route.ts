// GET  /api/parent/fixtures → upcoming fixtures for a parent, with check-in and matchday support state
// POST /api/parent/fixtures → { fixtureId, action: 'checkin' | 'transport' }

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { confirmParentFixture, listParentFixtures } from '@/lib/parent/fixtures';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const locked = await refuseIfLocked(user.id);
  if (locked) return locked;
  return NextResponse.json({ fixtures: await listParentFixtures(user.id) });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const locked = await refuseIfLocked(user.id);
  if (locked) return locked;
  const body = ((await readJson(req)) ?? {}) as { fixtureId?: unknown; action?: unknown };
  const res = await confirmParentFixture(user.id, body.fixtureId, body.action);
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json(res);
}
