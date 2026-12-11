// GET /api/academy/junior/:userId → a parent's view of one linked child's Academy.
// The id is the child's user id. Consent and the under-18 checks happen in juniorAcademy.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { juniorAcademy } from '@/lib/academy/refine';
import { fail, unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

type Context = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Context) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const { id } = await params;
  const res = await juniorAcademy(user.id, id);
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json(res.view);
}
