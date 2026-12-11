// GET    /api/net-lab/sessions/:id -> { session }
// DELETE /api/net-lab/sessions/:id -> { ok: true }  removes the clips too

import { NextRequest } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, unauthorized } from '@/lib/utils/http';
import { apiReply, deleteSession, readSession } from '@/lib/net-lab/service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { id } = await params;
  if (!UUID.test(id)) return fail('Session not found.', 404);
  return apiReply(await readSession(supabase, user.id, id));
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { id } = await params;
  if (!UUID.test(id)) return fail('Session not found.', 404);
  return apiReply(await deleteSession(supabase, user.id, id));
}
