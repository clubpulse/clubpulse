// Server-only. Coach verification of practice plans, and plans a coach builds for a player or a squad.
//
// Every coach action here goes through isLinked(), which calls public.is_linked_coach: a real coach, linked to the player
// by a squad or a confirmed or completed booking, with a cleared DBS check when the player is under 18. An unlinked coach
// cannot read, edit, verify or create a plan for a player.

import { createAdminClient } from '@/lib/supabase/admin';
import { awardV1, ref as v1ref } from '@/lib/scores/v1';
import { cleanPlan, libraryPlan, type Plan } from '@/lib/academy/logic';
import { coachAiPlan } from '@/lib/academy/plan-ai';
import { gameHintFor, isCoach, isMissingRelation, readRows } from '@/lib/academy/refine';
import {
  applyDayEdits, cleanNote, isVerificationStatus, transition, type VerificationStatus,
} from '@/lib/academy/plan-status';
import { guidanceLine, type CoachBuildInput } from '@/lib/academy/plan-build';

type Admin = ReturnType<typeof createAdminClient>;
type Failure = { ok: false; error: string; status: number };

const NOT_LINKED = 'You can only work with players you coach.';

/** The one safeguarding gate. Fails closed: an error from the database means not linked. */
export async function isLinked(admin: Admin, coachId: string, playerId: string): Promise<boolean> {
  try {
    const { data, error } = await admin.rpc('is_linked_coach', { p_coach: coachId, p_player: playerId });
    return !error && data === true;
  } catch {
    return false;
  }
}

async function namesFor(admin: Admin, ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids)];
  if (!unique.length) return new Map();
  const rows = await readRows<{ id: string; full_name: string | null; display_name: string | null }>(
    admin.from('profiles').select('id, full_name, display_name').in('id', unique),
  );
  return new Map(rows.map((r) => [r.id, (r.display_name || r.full_name || 'Coach').trim()]));
}

type PlanRow = {
  id: string; user_id: string; focus: string; role: string; sessions: number; minutes: number; plan: Plan; source: string; created_at: string;
  created_by: string | null; verification_status: string; requested_coach_id: string | null; verified_by: string | null; verified_at: string | null; coach_notes: string | null;
};
const PLAN_COLUMNS = 'id, user_id, focus, role, sessions, minutes, plan, source, created_at, created_by, verification_status, requested_coach_id, verified_by, verified_at, coach_notes';

const statusOf = (row: Pick<PlanRow, 'verification_status'>): VerificationStatus => (isVerificationStatus(row.verification_status) ? row.verification_status : 'draft');

// ── Player: pick a coach and send the plan ───────────────────────────────────

export type LinkedCoach = { id: string; name: string };

/** Coaches this player can send a plan to: each one passes the linked-coach gate. */
export async function listLinkedCoaches(userId: string): Promise<LinkedCoach[]> {
  const admin = createAdminClient();
  const [squads, bookings] = await Promise.all([
    readRows<{ squad_id: string }>(admin.from('academy_squad_members').select('squad_id').eq('player_id', userId)),
    readRows<{ coach_user_id: string }>(admin.from('coaching_bookings').select('coach_user_id').eq('player_user_id', userId).in('status', ['confirmed', 'completed'])),
  ]);
  const squadCoaches = squads.length
    ? await readRows<{ coach_id: string }>(admin.from('academy_squads').select('coach_id').in('id', squads.map((s) => s.squad_id)))
    : [];
  const candidates = [...new Set([...squadCoaches.map((c) => c.coach_id), ...bookings.map((b) => b.coach_user_id)])].filter((id) => id && id !== userId);
  const checks = await Promise.all(candidates.map(async (id) => ((await isLinked(admin, id, userId)) ? id : null)));
  const linked = checks.filter((id): id is string => !!id);
  const names = await namesFor(admin, linked);
  return linked.map((id) => ({ id, name: names.get(id) ?? 'Coach' })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Sends the player's own plan to a linked coach. */
export async function submitForVerification(userId: string, planId: string, coachId: string): Promise<{ ok: true; coachName: string } | Failure> {
  const admin = createAdminClient();
  if (!coachId || coachId === userId) return { ok: false, error: 'Pick a coach.', status: 400 };
  const rows = await readRows<PlanRow>(admin.from('academy_plans').select(PLAN_COLUMNS).eq('id', planId).eq('user_id', userId));
  const row = rows[0];
  if (!row) return { ok: false, error: 'Plan not found.', status: 404 };
  const next = transition(statusOf(row), { type: 'submit' });
  if (!next.ok) return { ok: false, error: next.error, status: 409 };
  if (!(await isLinked(admin, coachId, userId))) return { ok: false, error: 'That coach is not linked to you yet.', status: 403 };
  const { error } = await admin
    .from('academy_plans')
    .update({ verification_status: next.to, requested_coach_id: coachId, coach_notes: null, verified_by: null, verified_at: null, updated_at: new Date().toISOString() })
    .eq('id', planId).eq('user_id', userId).eq('verification_status', statusOf(row));
  if (error) return { ok: false, error: isMissingRelation(error) || /column/i.test(error.message ?? '') ? 'Coach verification is not switched on yet.' : 'Could not send the plan. Please try again.', status: 500 };
  const names = await namesFor(admin, [coachId]);
  return { ok: true, coachName: names.get(coachId) ?? 'your coach' };
}

/** The verification details a player sees on their latest plan. */
export type PlanVerification = {
  id: string | null;
  status: VerificationStatus;
  coachName: string | null;
  verifiedAt: string | null;
  coachNotes: string | null;
  madeByCoach: boolean;
};
export const DRAFT_VERIFICATION: PlanVerification = { id: null, status: 'draft', coachName: null, verifiedAt: null, coachNotes: null, madeByCoach: false };

export async function verificationFor(admin: Admin, userId: string, row: Partial<PlanRow> & { id: string }): Promise<PlanVerification> {
  const status = row.verification_status && isVerificationStatus(row.verification_status) ? row.verification_status : 'draft';
  const coachId = row.verified_by ?? row.requested_coach_id ?? null;
  const names = coachId ? await namesFor(admin, [coachId]) : new Map<string, string>();
  return {
    id: row.id,
    status,
    coachName: coachId ? names.get(coachId) ?? 'Your coach' : null,
    verifiedAt: row.verified_at ?? null,
    coachNotes: row.coach_notes ?? null,
    madeByCoach: !!row.created_by && row.created_by !== userId,
  };
}

/** The ids, out of those given, this coach may build and verify plans for. */
export async function linkedPlayerIds(coachId: string, ids: string[]): Promise<string[]> {
  const admin = createAdminClient();
  const checks = await Promise.all(ids.slice(0, 200).map(async (id) => ((await isLinked(admin, coachId, id)) ? id : null)));
  return checks.filter((id): id is string => !!id);
}

// ── Coach: the review queue ──────────────────────────────────────────────────

export type ReviewItem = {
  id: string; playerId: string; playerName: string; focus: string; sessions: number; minutes: number; plan: Plan; requestedAt: string; fromAi: boolean;
};

/** Plans waiting for this coach. A plan whose player is no longer linked drops out of the queue. */
export async function reviewQueue(coachId: string): Promise<{ ok: true; items: ReviewItem[] } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can use this.', status: 403 };
  const rows = await readRows<PlanRow>(
    admin.from('academy_plans').select(PLAN_COLUMNS).eq('requested_coach_id', coachId).eq('verification_status', 'pending_review').order('created_at', { ascending: false }).limit(50),
  );
  const linked = await Promise.all(rows.map(async (r) => ((await isLinked(admin, coachId, r.user_id)) ? r : null)));
  const visible = linked.filter((r): r is PlanRow => !!r);
  const names = await namesFor(admin, visible.map((r) => r.user_id));
  return {
    ok: true,
    items: visible.map((r) => ({
      id: r.id, playerId: r.user_id, playerName: names.get(r.user_id) ?? 'Player', focus: r.focus, sessions: r.sessions, minutes: r.minutes,
      plan: r.plan, requestedAt: r.created_at, fromAi: r.source === 'ai',
    })),
  };
}

async function loadForReview(admin: Admin, coachId: string, planId: string): Promise<{ row: PlanRow } | Failure> {
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  const rows = await readRows<PlanRow>(admin.from('academy_plans').select(PLAN_COLUMNS).eq('id', planId).eq('requested_coach_id', coachId));
  const row = rows[0];
  // A plan that is not addressed to this coach looks the same as one that does not exist
  if (!row) return { ok: false, error: 'Plan not found.', status: 404 };
  if (!(await isLinked(admin, coachId, row.user_id))) return { ok: false, error: NOT_LINKED, status: 403 };
  return { row };
}

export async function verifyPlan(
  coachId: string,
  planId: string,
  input: { edits?: unknown; note?: unknown },
): Promise<{ ok: true } | Failure> {
  const admin = createAdminClient();
  const loaded = await loadForReview(admin, coachId, planId);
  if (!('row' in loaded)) return loaded;
  const { row } = loaded;
  const next = transition(statusOf(row), { type: 'verify' });
  if (!next.ok) return { ok: false, error: next.error, status: 409 };
  const edited = applyDayEdits(row.plan, input.edits);
  const note = cleanNote(input.note);
  const now = new Date().toISOString();
  const { error } = await admin
    .from('academy_plans')
    .update({ plan: edited, verification_status: next.to, verified_by: coachId, verified_at: now, coach_notes: note || null, updated_at: now })
    .eq('id', planId).eq('requested_coach_id', coachId).eq('verification_status', 'pending_review');
  if (error) return { ok: false, error: 'Could not verify the plan. Please try again.', status: 500 };
  return { ok: true };
}

export async function requestChanges(coachId: string, planId: string, note: unknown): Promise<{ ok: true } | Failure> {
  const admin = createAdminClient();
  const loaded = await loadForReview(admin, coachId, planId);
  if (!('row' in loaded)) return loaded;
  const { row } = loaded;
  const clean = cleanNote(note);
  const next = transition(statusOf(row), { type: 'request_changes', note: clean });
  if (!next.ok) return { ok: false, error: next.error, status: next.error.startsWith('Say') ? 400 : 409 };
  const { error } = await admin
    .from('academy_plans')
    .update({ verification_status: next.to, coach_notes: clean, verified_by: null, verified_at: null, updated_at: new Date().toISOString() })
    .eq('id', planId).eq('requested_coach_id', coachId).eq('verification_status', 'pending_review');
  if (error) return { ok: false, error: 'Could not send the plan back. Please try again.', status: 500 };
  return { ok: true };
}

// ── Coach: build a plan for a player or squad ────────────────────────────────

async function resolveTargets(admin: Admin, coachId: string, target: CoachBuildInput['target']): Promise<string[] | Failure> {
  if ('squadId' in target) {
    const squad = await readRows<{ id: string }>(admin.from('academy_squads').select('id').eq('id', target.squadId).eq('coach_id', coachId));
    if (!squad.length) return { ok: false, error: 'Squad not found.', status: 404 };
    const members = await readRows<{ player_id: string }>(admin.from('academy_squad_members').select('player_id').eq('squad_id', target.squadId));
    const ids = [...new Set(members.map((m) => m.player_id))].filter((id) => id !== coachId);
    if (!ids.length) return { ok: false, error: 'That squad has no players.', status: 400 };
    for (const id of ids) if (!(await isLinked(admin, coachId, id))) return { ok: false, error: NOT_LINKED, status: 403 };
    return ids;
  }
  if (!(await isLinked(admin, coachId, target.playerId))) return { ok: false, error: NOT_LINKED, status: 403 };
  return [target.playerId];
}

/** Writes a preview for the coach to edit. Nothing is saved. */
export async function buildCoachPlan(coachId: string, input: CoachBuildInput): Promise<{ ok: true; plan: Plan; fromAi: boolean; players: number } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  const targets = await resolveTargets(admin, coachId, input.target);
  if (!Array.isArray(targets)) return targets;
  // One player: start from their own Analyse marks. A squad has no single set of marks, so it starts from the coach's note.
  const hint = targets.length === 1 ? await gameHintFor(targets[0]) : null;
  const fromAi = await coachAiPlan(input.request, new Set(), hint, guidanceLine(input.experience, input.guidance));
  const plan = fromAi ?? libraryPlan(input.request, new Set(), hint);
  if (hint?.line) plan.gameNote = hint.line;
  return { ok: true, plan, fromAi: !!fromAi, players: targets.length };
}

/** Saves the coach's edited plan as verified and assigns it to the player, or to every member of the squad. */
export async function approveAndAssign(
  coachId: string,
  input: CoachBuildInput & { plan: unknown; coachNote?: unknown; fromAi?: boolean },
): Promise<{ ok: true; count: number } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  const targets = await resolveTargets(admin, coachId, input.target);
  if (!Array.isArray(targets)) return targets;
  const plan = cleanPlan(input.plan, input.request);
  if (!plan) return { ok: false, error: 'That plan is not complete. Check each session has a title and something to do.', status: 400 };
  const source = input.fromAi === false ? 'library' : 'ai';
  const note = cleanNote(input.coachNote);
  const now = new Date().toISOString();
  const squadId = 'squadId' in input.target ? input.target.squadId : null;

  const { error } = await admin.from('academy_plans').insert(targets.map((player) => ({
    user_id: player, focus: input.request.focus, role: input.request.role, sessions: input.request.sessions, minutes: input.request.minutes,
    plan, source, created_by: coachId, verification_status: 'verified', requested_coach_id: coachId, verified_by: coachId, verified_at: now,
    coach_notes: note || null, updated_at: now,
  })));
  if (error) return { ok: false, error: isMissingRelation(error) || /column/i.test(error.message ?? '') ? 'Coach plans are not switched on yet.' : 'Could not save the plan. Please try again.', status: 500 };

  const { data: assigned, error: assignError } = await admin.from('academy_assignments').insert(targets.map((player_id) => ({
    coach_id: coachId, player_id, squad_id: squadId, kind: 'plan', plan, focus: input.request.focus,
  }))).select('id');
  if (assignError) return { ok: false, error: isMissingRelation(assignError) ? 'Assignments are not switched on yet.' : 'The plan was saved but could not be sent. Try again from the Coach Desk.', status: 500 };
  const assignmentId = (assigned as Array<{ id: string }> | null)?.[0]?.id;
  if (assignmentId) await awardV1(coachId, 'v1_coach_drill', v1ref.drill(assignmentId));
  return { ok: true, count: targets.length };
}
