// GET /api/coach/students → the coach's students (anyone with a session booked), their access level (full or limited
// until a DBS check is valid), and a one-line progress summary for each.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { refuseIfLocked } from '@/lib/account/lock';
import { coachAccess } from '@/lib/launch/rules';
import { ukToday } from '@/lib/utils/uk-date';
import { fail, unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const admin = createAdminClient();
  const { data: profile } = await admin.from('coach_profiles').select('id').eq('user_id', user.id).limit(1);
  if (!((profile ?? []) as unknown[]).length) return fail('This is for coaches.', 403);

  const [{ data: dbs }, { data: bookings }] = await Promise.all([
    admin.from('dbs_checks').select('status, expiry_date').eq('user_id', user.id),
    admin.from('coaching_bookings').select('player_user_id, session_date, status').eq('coach_user_id', user.id).neq('status', 'cancelled').order('session_date', { ascending: false }),
  ]);
  const access = coachAccess((dbs ?? []) as Array<{ status: string; expiry_date: string | null }>, ukToday());

  const sessions = new Map<string, { count: number; last: string }>();
  for (const b of (bookings ?? []) as Array<{ player_user_id: string; session_date: string }>) {
    const s = sessions.get(b.player_user_id);
    sessions.set(b.player_user_id, { count: (s?.count ?? 0) + 1, last: s?.last ?? b.session_date });
  }
  const ids = [...sessions.keys()];
  if (!ids.length) return NextResponse.json({ access, students: [] });

  const [{ data: people }, { data: marks }, { data: members }] = await Promise.all([
    admin.from('profiles').select('id, full_name').in('id', ids),
    admin.from('analysis_results').select('user_id, created_at, coaching_paragraph, result_json').in('user_id', ids).order('created_at', { ascending: false }).limit(200),
    admin.from('club_members').select('user_id, is_junior').in('user_id', ids).eq('is_active', true),
  ]);
  const juniors = new Set(((members ?? []) as Array<{ user_id: string; is_junior: boolean | null }>).filter((m) => m.is_junior).map((m) => m.user_id));
  const names = new Map(((people ?? []) as Array<{ id: string; full_name: string | null }>).map((p) => [p.id, p.full_name ?? 'Player']));
  const latest = new Map<string, { mark: number | null; fix: string | null }>();
  for (const m of (marks ?? []) as Array<{ user_id: string; coaching_paragraph: string | null; result_json: { overall?: number } | null }>) {
    if (!latest.has(m.user_id)) latest.set(m.user_id, { mark: typeof m.result_json?.overall === 'number' ? Math.round(m.result_json.overall) : null, fix: m.coaching_paragraph });
  }

  const students = ids.map((id) => {
    const junior = juniors.has(id);
    return { id, name: names.get(id) ?? 'Player', junior, sessions: sessions.get(id)!.count, lastSession: sessions.get(id)!.last, mark: latest.get(id)?.mark ?? null, fix: latest.get(id)?.fix ?? null,
      // Until the DBS check is valid a coach cannot work with under-18s
      blocked: junior && access === 'limited' };
  });
  return NextResponse.json({ access, students });
}
