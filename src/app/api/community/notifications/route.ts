// GET  /api/community/notifications            → your notifications, newest first, and how many are unread
// POST /api/community/notifications { id? }    → mark one read, or all when no id is given

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { readJson, unauthorized, fail } from '@/lib/utils/http';
import { communityOpen, holdFor } from '@/lib/community/service';
import { getNotifications, markRead } from '@/lib/community/notify';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const admin = createAdminClient();
  const hold = await holdFor(admin, user.id);
  if (hold) return fail(hold, 403);
  return NextResponse.json(await getNotifications(admin, user.id));
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const admin = createAdminClient();
  const hold = await holdFor(admin, user.id);
  if (hold) return fail(hold, 403);
  const body = (await readJson(req)) as { id?: unknown } | null;
  await markRead(admin, user.id, typeof body?.id === 'string' ? body.id : undefined);
  return NextResponse.json({ ok: true });
}
