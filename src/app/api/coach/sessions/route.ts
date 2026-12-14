// GET /api/coach/sessions → the coach's own bookings (read only), upcoming and past, with the player's name.
// Same table and same coach-only gate as /api/coach/students. A booking with an under-18 is shown by first name only
// until the coach's DBS check is valid.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { refuseIfLocked } from '@/lib/account/lock';
import { coachAccess } from '@/lib/launch/rules';
import { ukToday } from '@/lib/utils/uk-date';
import { fail, unauthorized } from '@/lib/utils/http';

type Row = { id: string; player_user_id: string; session_date: string; session_time: string | null; status: string; scores_paid: number | null; listing: { title?: string } | Array<{ title?: string }> | null };

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const admin = createAdminClient();
  const { data: profile } = await admin.from('coach_profiles').select('id').eq('user_id', user.id).limit(1);
  if (!((profile ?? []) as unknown[]).length) return fail('This is for coaches.', 403);

  const [{ data: dbs }, { data: rows }] = await Promise.all([
    admin.from('dbs_checks').select('status, expiry_date').eq('user_id', user.id),
    admin.from('coaching_bookings').select('id, player_user_id, session_date, session_time, status, scores_paid, listing:coaching_listings ( title )').eq('coach_user_id', user.id).neq('status', 'cancelled').order('session_date', { ascending: true }).limit(300),
  ]);
  const access = coachAccess((dbs ?? []) as Array<{ status: string; expiry_date: string | null }>, ukToday());
  const bookings = (rows ?? []) as Row[];
  const ids = [...new Set(bookings.map((b) => b.player_user_id))];
  if (!ids.length) return NextResponse.json({ access, today: ukToday(), sessions: [] });

  const [{ data: people }, { data: members }] = await Promise.all([
    admin.from('profiles').select('id, full_name').in('id', ids),
    admin.from('club_members').select('user_id, is_junior').in('user_id', ids).eq('is_active', true),
  ]);
  const names = new Map(((people ?? []) as Array<{ id: string; full_name: string | null }>).map((p) => [p.id, p.full_name ?? 'Player']));
  const juniors = new Set(((members ?? []) as Array<{ user_id: string; is_junior: boolean | null }>).filter((m) => m.is_junior).map((m) => m.user_id));

  const sessions = bookings.map((b) => {
    const junior = juniors.has(b.player_user_id);
    const full = names.get(b.player_user_id) ?? 'Player';
    const listing = Array.isArray(b.listing) ? b.listing[0] : b.listing;
    return { id: b.id, date: b.session_date, time: b.session_time, status: b.status, paid: b.scores_paid ?? 0, title: listing?.title ?? 'Coaching session', player: junior && access === 'limited' ? full.split(' ')[0] : full, junior };
  });
  return NextResponse.json({ access, today: ukToday(), sessions });
}
