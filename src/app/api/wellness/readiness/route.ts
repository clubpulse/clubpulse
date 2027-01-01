// GET  /api/wellness/readiness → today's check-in (or null) and the last four weeks
// POST /api/wellness/readiness { sleep, mood, soreness, stress, notes? } → save today's check-in
// Adults keep this private. A junior's verified parent or guardian can download a Wellness summary.
// Coaches see averages only, through the website's consent settings. Notes are never printed.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { readinessToday, readinessTrendFor, saveReadinessFor } from '@/lib/wellness/service';
import { refuseIfLocked } from '@/lib/account/lock';
import { refuseIfWellnessDenied } from '@/lib/wellness/eligibility-server';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const denied = await refuseIfWellnessDenied(user.id, 'checkin'); if (denied) return denied; }
  const [today, trend] = await Promise.all([readinessToday(user.id), readinessTrendFor(user.id)]);
  if (!today.success) return fail(today.error);
  if (!trend.success) return fail(trend.error);
  return NextResponse.json({ ...today.data, trend: trend.data });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  { const denied = await refuseIfWellnessDenied(user.id, 'checkin'); if (denied) return denied; }
  const body = await readJson(req);
  // Free-text health notes are not approved for juniors: refuse rather than silently dropping them.
  if (body && typeof body === 'object' && typeof (body as { notes?: unknown }).notes === 'string' && (body as { notes: string }).notes.trim() !== '') {
    const denied = await refuseIfWellnessDenied(user.id, 'sensitive_notes');
    if (denied) return denied;
  }
  const r = await saveReadinessFor(user.id, body);
  return r.success ? NextResponse.json({ ok: true }) : fail(r.error);
}
