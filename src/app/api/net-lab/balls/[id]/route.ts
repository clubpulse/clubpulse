// PATCH  /api/net-lab/balls/:id  { runs?, wicket? }  the player's scorecard taps
// DELETE /api/net-lab/balls/:id  removes the clip too

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, parseBody, unauthorized } from '@/lib/utils/http';
import { apiReply, deleteBall, updateBall } from '@/lib/net-lab/service';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const patch = z.object({
  runs: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(6), z.null()]).optional(),
  wicket: z.boolean().optional(),
}).strict().refine((value) => value.runs !== undefined || value.wicket !== undefined, { message: 'Set the runs or the wicket.' });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { id } = await params;
  if (!UUID.test(id)) return fail('Ball not found.', 404);
  const parsed = await parseBody(req, patch, 'Set the runs or the wicket.');
  if ('response' in parsed) return parsed.response;
  return apiReply(await updateBall(supabase, user.id, id, parsed.data));
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { id } = await params;
  if (!UUID.test(id)) return fail('Ball not found.', 404);
  return apiReply(await deleteBall(supabase, user.id, id));
}
