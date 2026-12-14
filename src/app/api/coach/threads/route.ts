// GET /api/coach/threads → the coach's chat threads (read only): one row per student, with the last message.
// Same coach-only gate and the same table as /api/chat/coach. Off unless COACH_CHAT_ENABLED=true.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { refuseIfLocked } from '@/lib/account/lock';
import { fail, unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (process.env.COACH_CHAT_ENABLED !== 'true') return fail('Ask my coach is not open yet.', 404);
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const admin = createAdminClient();
  const { data: profile } = await admin.from('coach_profiles').select('id').eq('user_id', user.id).limit(1);
  if (!((profile ?? []) as unknown[]).length) return fail('This is for coaches.', 403);

  const { data: rows } = await admin.from('coach_chat_messages').select('student_id, sender_id, body, created_at').eq('coach_id', user.id).order('created_at', { ascending: false }).limit(300);
  const last = new Map<string, { body: string; at: string; mine: boolean }>();
  for (const m of (rows ?? []) as Array<{ student_id: string; sender_id: string; body: string; created_at: string }>) {
    if (!last.has(m.student_id)) last.set(m.student_id, { body: m.body, at: m.created_at, mine: m.sender_id === user.id });
  }
  const ids = [...last.keys()];
  if (!ids.length) return NextResponse.json({ threads: [] });
  const [{ data: people }, { data: members }] = await Promise.all([
    admin.from('profiles').select('id, full_name').in('id', ids),
    admin.from('club_members').select('user_id, is_junior').in('user_id', ids).eq('is_active', true),
  ]);
  const names = new Map(((people ?? []) as Array<{ id: string; full_name: string | null }>).map((p) => [p.id, p.full_name ?? 'Student']));
  const juniors = new Set(((members ?? []) as Array<{ user_id: string; is_junior: boolean | null }>).filter((m) => m.is_junior).map((m) => m.user_id));
  return NextResponse.json({ threads: ids.map((id) => ({ id, name: names.get(id) ?? 'Student', junior: juniors.has(id), ...last.get(id)! })) });
}
