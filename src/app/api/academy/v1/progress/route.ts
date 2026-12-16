// GET  /api/academy/v1/progress → age and band, per-lesson progress, level locks, whether a guardian must say yes first
// POST /api/academy/v1/progress { lessonId, part: 'theory' | 'practical' } → marks that part done
// The score is never posted here. It arrives from Analysis (POST /api/analysis/save-result with a lesson id).
import { refuseIfLocked } from '@/lib/account/lock';
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { getAgeInfo } from '@/lib/academy-v1/age';
import { CONTENT_VERSION } from '@/lib/academy-v1/content';
import { PASS_MARK, needsGuardianConsent } from '@/lib/academy-v1/rules';
import { hasActiveConsent, loadProgress, markPart, summarise } from '@/lib/academy-v1/server';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const [rows, age, consent] = await Promise.all([loadProgress(user.id), getAgeInfo(user.id), hasActiveConsent(user.id)]);
  return NextResponse.json({
    contentVersion: CONTENT_VERSION, passMark: PASS_MARK, age, consent,
    consentNeeded: needsGuardianConsent(age.age, consent),
    lessons: Object.fromEntries(rows.map((r) => [r.lesson_id, r])),
    ...summarise(rows),
  });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const body = (await readJson(req)) as { lessonId?: unknown; part?: unknown } | null;
  if (typeof body?.lessonId !== 'string' || (body.part !== 'theory' && body.part !== 'practical')) return fail('Say which lesson and which part.', 400);
  const res = await markPart(user.id, body.lessonId, body.part);
  return res.ok ? NextResponse.json({ row: res.row }) : fail(res.error, res.status);
}
