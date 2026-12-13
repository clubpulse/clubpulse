// GET /api/small-group -> published sessions (with how many have paid, and for a coach whether they showed interest)
// POST /api/small-group { sessionId } -> a coach expresses interest (DBS-verified coaches only)
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { expressInterest } from '@/lib/payments/small-group';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const db = createAdminClient();
  const { data: sessions } = await db.from('small_group_sessions').select('id, title, description, venue, starts_at, price_pence, min_players, max_players, status').eq('status', 'published').gte('starts_at', new Date().toISOString()).order('starts_at');
  const ids = (sessions ?? []).map((s) => s.id);
  const [{ data: paid }, { data: mine }, { data: booked }] = await Promise.all([
    ids.length ? db.from('small_group_bookings').select('session_id').eq('status', 'paid').in('session_id', ids) : Promise.resolve({ data: [] as { session_id: string }[] }),
    ids.length ? db.from('small_group_interest').select('session_id').eq('coach_user_id', user.id).in('session_id', ids) : Promise.resolve({ data: [] as { session_id: string }[] }),
    ids.length ? db.from('small_group_bookings').select('session_id').eq('user_id', user.id).eq('status', 'paid').in('session_id', ids) : Promise.resolve({ data: [] as { session_id: string }[] }),
  ]);
  const count = (id: string) => (paid ?? []).filter((p) => p.session_id === id).length;
  return NextResponse.json({
    sessions: (sessions ?? []).map((s) => ({ ...s, spots_left: Math.max(0, s.max_players - count(s.id)), interested: !!mine?.some((m) => m.session_id === s.id), booked: !!booked?.some((m) => m.session_id === s.id) })),
  });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const sessionId = ((await readJson(req)) as { sessionId?: unknown } | null)?.sessionId;
  if (typeof sessionId !== 'string') return fail('Choose a session.', 400);
  const res = await expressInterest(user.id, sessionId);
  return res.ok ? NextResponse.json({ ok: true }) : fail(res.error, res.status);
}
