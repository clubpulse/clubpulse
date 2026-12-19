// GET  /api/academy/coach → players, squads and lessons a coach can assign
// POST /api/academy/coach → { action: 'squad' | 'assign' | 'feedback' | 'mark' | 'build_plan' | 'approve_plan' | 'verify_plan' | 'request_changes', ... }

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { assignWork, leaveFeedback, listCoachDesk, markPathwayStep, saveSquad } from '@/lib/academy/refine';
import { approveAndAssign, buildCoachPlan, linkedPlayerIds, requestChanges, reviewQueue, verifyPlan } from '@/lib/academy/plan-verify';
import { parseCoachBuild } from '@/lib/academy/plan-build';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { refuseIfLocked } from '@/lib/account/lock';

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const desk = await listCoachDesk(user.id);
  if (!desk.ok) return fail(desk.error, desk.status);
  const reviews = await reviewQueue(user.id);
  const linked = new Set(await linkedPlayerIds(user.id, desk.players.map((p) => p.id)));
  return NextResponse.json({ ...desk, buildPlayers: desk.players.filter((p) => linked.has(p.id)), reviews: reviews.ok ? reviews.items : [] });
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }
  const body = ((await readJson(req)) ?? {}) as Record<string, unknown>;
  const action = body.action;

  if (action === 'squad') {
    const res = await saveSquad(user.id, String(body.name ?? ''), Array.isArray(body.playerIds) ? body.playerIds.filter((id): id is string => typeof id === 'string') : []);
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  if (action === 'assign') {
    const kind = body.kind === 'plan' ? 'plan' : body.kind === 'lesson' ? 'lesson' : null;
    if (!kind) return fail('Choose a lesson or a plan.', 400);
    const res = await assignWork(user.id, {
      playerId: typeof body.playerId === 'string' ? body.playerId : null,
      squadId: typeof body.squadId === 'string' ? body.squadId : null,
      kind,
      lessonId: typeof body.lessonId === 'string' ? body.lessonId : null,
    });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  if (action === 'feedback') {
    const res = await leaveFeedback(user.id, {
      playerId: String(body.playerId ?? ''),
      lessonId: String(body.lessonId ?? ''),
      note: String(body.note ?? ''),
      focus: String(body.focus ?? ''),
    });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  if (action === 'mark') {
    const res = await markPathwayStep(user.id, {
      playerId: String(body.playerId ?? ''),
      pathway: String(body.pathway ?? ''),
      tier: String(body.tier ?? ''),
      status: String(body.status ?? ''),
    });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  if (action === 'build_plan' || action === 'approve_plan') {
    const input = parseCoachBuild(body);
    if (typeof input === 'string') return fail(input, 400);
    if (action === 'build_plan') {
      const res = await buildCoachPlan(user.id, input);
      if (!res.ok) return fail(res.error, res.status);
      return NextResponse.json(res);
    }
    const res = await approveAndAssign(user.id, { ...input, plan: body.plan, coachNote: body.coachNote, fromAi: body.fromAi !== false });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  if (action === 'verify_plan' || action === 'request_changes') {
    const planId = typeof body.planId === 'string' ? body.planId : '';
    if (!planId) return fail('Pick a plan.', 400);
    const res = action === 'verify_plan'
      ? await verifyPlan(user.id, planId, { edits: body.edits, note: body.note })
      : await requestChanges(user.id, planId, body.note);
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json(res);
  }
  return fail('Unknown action.', 400);
}
