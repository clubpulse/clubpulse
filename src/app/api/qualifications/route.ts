// GET  /api/qualifications → course types and the caller's log
// POST /api/qualifications { courseTypeId, completedDate, certificateNumber?, expiresDate? }
// Same log the website uses. The phone calls this route.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { getPrimaryClubId } from '@/lib/scores/context';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

export async function GET(req: NextRequest) {
  const { user, supabase } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const clubId = await getPrimaryClubId(user.id);
  const { data: courses, error } = await supabase.from('ecb_course_types').select('id, name, category, level, creds_reward, validity_months, description, display_order').order('display_order');
  if (error) return NextResponse.json({ clubId, courses: [], mine: [], unavailable: 'Qualifications are not available yet.' });
  const { data: mine } = clubId
    ? await supabase.from('member_qualifications').select('id, completed_date, expires_date, is_verified, creds_awarded, course:ecb_course_types(name, category)').eq('user_id', user.id).eq('club_id', clubId).order('completed_date', { ascending: false })
    : { data: [] };
  return NextResponse.json({ clubId, courses: courses ?? [], mine: mine ?? [], unavailable: null });
}

export async function POST(req: NextRequest) {
  const { user, supabase } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const clubId = await getPrimaryClubId(user.id);
  if (!clubId) return fail('Join a club before you log a qualification.', 400);
  const body = ((await readJson(req)) ?? {}) as { courseTypeId?: string; completedDate?: string; certificateNumber?: string; expiresDate?: string };
  if (!body.courseTypeId || !/^\d{4}-\d{2}-\d{2}$/.test(body.completedDate ?? '')) return fail('Choose a course and the date you completed it.', 400);
  const { data, error } = await supabase.rpc('log_qualification', {
    p_club_id: clubId,
    p_course_type_id: body.courseTypeId,
    p_completed_date: body.completedDate,
    p_certificate_number: body.certificateNumber ?? null,
    p_expires_date: body.expiresDate ?? null,
  });
  if (error) return fail('Could not save that qualification.', 500);
  const result = data as { ok?: boolean; error?: string; creds_awarded?: number };
  if (!result?.ok) {
    const msg = result?.error === 'already_logged' ? 'You have already logged this qualification for that date.' : 'Could not save that qualification.';
    return fail(msg, 400);
  }
  return NextResponse.json({ credsAwarded: result.creds_awarded ?? 0 });
}
