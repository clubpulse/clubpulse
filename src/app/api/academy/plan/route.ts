// POST /api/academy/plan  { focus, role, sessions, minutes } → a one-week practice plan
// POST /api/academy/plan  { action: 'submit', planId, coachId } → send the plan to a linked coach to verify
// Written by Coach AI from the lesson library; falls back to a library-only plan if the AI is unavailable.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createPlan } from '@/lib/academy/service';
import { submitForVerification } from '@/lib/academy/plan-verify';
import { parsePlanRequest } from '@/lib/academy/logic';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const body = await readJson(req);
  if ((body as { action?: unknown } | null)?.action === 'submit') {
    const b = body as { planId?: unknown; coachId?: unknown };
    if (typeof b.planId !== 'string' || typeof b.coachId !== 'string') return fail('Pick a plan and a coach.', 400);
    const sent = await submitForVerification(user.id, b.planId, b.coachId);
    if (!sent.ok) return fail(sent.error, sent.status);
    return NextResponse.json({ ok: true, coachName: sent.coachName });
  }

  const request = parsePlanRequest(body);
  if (typeof request === 'string') return fail(request, 400);

  const created = await createPlan(user.id, request);
  if (!created.ok) return fail(created.error, created.status);
  return NextResponse.json({ plan: created.plan, plansLeftThisWeek: created.plansLeftThisWeek });
}
