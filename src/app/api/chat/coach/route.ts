// Ask my coach. A chat between a student and a coach they have booked.
//   GET  /api/chat/coach?with=<coach or student id>   → the thread, for either person
//   GET  /api/chat/coach?child=<child profile id>&with=<coach id>   → the same thread, read-only, for a linked parent
//   POST /api/chat/coach { to, body }                  → send
// A coach waiting for a valid DBS check cannot message an under-18. Off unless COACH_CHAT_ENABLED=true.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor, refuseIfLocked } from '@/lib/account/lock';
import { cleanMessage, coachAccess, mayChat } from '@/lib/launch/rules';
import { isUuid } from '@/lib/mobile/club-data';
import { ukToday } from '@/lib/utils/uk-date';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export const coachChatOpen = () => process.env.COACH_CHAT_ENABLED === 'true';
type Admin = ReturnType<typeof createAdminClient>;

async function thread(admin: Admin, coach: string, student: string) {
  const { data } = await admin.from('coach_chat_messages').select('id, sender_id, body, created_at').eq('coach_id', coach).eq('student_id', student).order('created_at', { ascending: true }).limit(200);
  return ((data ?? []) as Array<{ id: string; sender_id: string; body: string; created_at: string }>);
}

async function hasBooking(admin: Admin, coach: string, student: string): Promise<boolean> {
  const { data } = await admin.from('coaching_bookings').select('id').eq('coach_user_id', coach).eq('player_user_id', student).neq('status', 'cancelled').limit(1);
  return ((data ?? []) as unknown[]).length > 0;
}

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!coachChatOpen()) return fail('Ask my coach is not open yet.', 404);
  // A student's list of coaches they can ask
  if (req.nextUrl.searchParams.get('list') === 'mine') {
    { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
    const a = createAdminClient();
    const { data: rows } = await a.from('coaching_bookings').select('coach_user_id').eq('player_user_id', user.id).neq('status', 'cancelled');
    const ids = [...new Set(((rows ?? []) as Array<{ coach_user_id: string }>).map((r) => r.coach_user_id))];
    const { data: people } = ids.length ? await a.from('profiles').select('id, full_name').in('id', ids) : { data: [] };
    const names = new Map(((people ?? []) as Array<{ id: string; full_name: string | null }>).map((p) => [p.id, p.full_name ?? 'Coach']));
    return NextResponse.json({ coaches: ids.map((id) => ({ id, name: names.get(id) ?? 'Coach' })) });
  }
  const other = req.nextUrl.searchParams.get('with');
  const child = req.nextUrl.searchParams.get('child');
  if (!other || !isUuid(other)) return fail('Choose who to read the chat with.', 400);
  const admin = createAdminClient();

  // A parent reads their child's chats, and cannot write in them
  if (child) {
    if (!isUuid(child)) return fail('Child not found', 404);
    const { data: link } = await admin.from('parent_child_links').select('child_profiles ( linked_user_id )').eq('parent_id', user.id).eq('child_id', child).maybeSingle();
    const cp = (link as { child_profiles?: { linked_user_id?: string | null } | Array<{ linked_user_id?: string | null }> } | null)?.child_profiles;
    const studentId = (Array.isArray(cp) ? cp[0] : cp)?.linked_user_id;
    if (!studentId) return fail('Child not found', 404);
    return NextResponse.json({ readOnly: true, messages: await thread(admin, other, studentId) });
  }

  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  // The caller is the coach or the student; the other id is the opposite party
  const asCoach = await hasBooking(admin, user.id, other);
  const asStudent = !asCoach && (await hasBooking(admin, other, user.id));
  if (!asCoach && !asStudent) return fail('Chat not found', 404);
  return NextResponse.json({ readOnly: false, messages: await thread(admin, asCoach ? user.id : other, asCoach ? other : user.id) });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!coachChatOpen()) return fail('Ask my coach is not open yet.', 404);
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const input = (await readJson(req)) as { to?: unknown; body?: unknown } | null;
  if (!input || typeof input.to !== 'string' || !isUuid(input.to)) return fail('Choose who to message.', 400);
  const msg = cleanMessage(input.body);
  if (!msg.ok) return fail(msg.error, 400);

  const admin = createAdminClient();
  const asCoach = await hasBooking(admin, user.id, input.to);
  const coachId = asCoach ? user.id : input.to;
  const studentId = asCoach ? input.to : user.id;
  if (!asCoach && !(await hasBooking(admin, coachId, studentId))) return fail('You can chat with a coach once you have booked a session.', 403);

  const [{ data: dbs }, state] = await Promise.all([
    admin.from('dbs_checks').select('status, expiry_date').eq('user_id', coachId),
    accountLockFor(admin, studentId).catch(() => null),
  ]);
  const ok = mayChat({ hasBooking: true, studentJunior: !!state?.junior, coachAccess: coachAccess((dbs ?? []) as Array<{ status: string; expiry_date: string | null }>, ukToday()) });
  if (!ok.ok) return fail(ok.error, 403);

  const { error } = await admin.from('coach_chat_messages').insert({ coach_id: coachId, student_id: studentId, sender_id: user.id, body: msg.body });
  if (error) return fail('Could not send that just now.', 500);
  return NextResponse.json({ ok: true });
}
