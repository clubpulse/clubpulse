// GET  /api/parent/fixtures → upcoming fixtures for a parent's verified juniors, with check-in and transport flags
// POST /api/parent/fixtures → { fixtureId, kind: 'checkin' | 'transport' }

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { confirmParentFixture, listParentFixtures } from '@/lib/parent/fixtures';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  return NextResponse.json({ fixtures: await listParentFixtures(user.id) });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const body = ((await readJson(req)) ?? {}) as { fixtureId?: unknown; kind?: unknown };
  const res = await confirmParentFixture(user.id, body.fixtureId, body.kind);
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json(res);
}
