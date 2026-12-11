// Server-only. Assignments, feedback, pathway marks, drill clips, the Analyse link
// and a parent's view of a junior. Every read treats a missing table as empty, so a
// preview database that has not had the migration yet still loads Academy.

import { createAdminClient } from '@/lib/supabase/admin';
import { getPrimaryClubId } from '@/lib/scores/context';
import { ageOn } from '@/lib/community/age';
import { shownName } from '@/lib/community/rules';
import { rebuild, progressByKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { weakestMeasure } from '@/lib/analysis/pose-metrics';
import { LESSONS, TRACKS, getLesson } from '@/lib/academy/content';
import { buildOverview, type Plan, type Progress } from '@/lib/academy/logic';
import { fixForMark, type FixIt } from '@/lib/academy/fixit';
import { chooseNext, type NextAction } from '@/lib/academy/next';
import {
  PATHWAYS, TIER_LABEL, currentStep, isPathwayKey, isTier, pathwayBadge, pathwayByKey, pathwaySecure, stepDetail,
  type PathwayKey, type StepMark, type Tier,
} from '@/lib/academy/pathways';
import { PARENT_VIEW_MESSAGE, coachMayWorkWith, parentMayViewJunior, type ConsentAction } from '@/lib/academy/access';

type Admin = ReturnType<typeof createAdminClient>;
type DbError = { code?: string; message?: string } | null;

export function isMissingRelation(error: DbError): boolean {
  if (!error) return false;
  const message = error.message ?? '';
  return error.code === '42P01' || error.code === 'PGRST205' || /does not exist|schema cache|could not find the table/i.test(message);
}

async function readRows<T>(query: PromiseLike<{ data: T[] | null; error: DbError }>): Promise<T[]> {
  try {
    const { data, error } = await query;
    if (error) return [];
    return data ?? [];
  } catch {
    return [];
  }
}

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '');

export type FeedbackView = { lessonId: string; lessonTitle: string; note: string; focus: string; createdAt: string };
export type AssignmentView = {
  id: string;
  kind: 'lesson' | 'plan';
  title: string;
  detail: string;
  lessonId: string | null;
  plan: Plan | null;
  createdAt: string;
};
export type PathwayView = {
  key: PathwayKey;
  title: string;
  blurb: string;
  current: Tier;
  currentLabel: string;
  secure: boolean;
  steps: Array<ReturnType<typeof stepDetail> & { status: 'open' | 'learning' | 'secure' }>;
};
export type JuniorLink = { childId: string; userId: string; name: string };

export type AcademyExtras = {
  next: NextAction;
  fix: FixIt | null;
  trend: string | null;
  pathways: PathwayView[];
  assignments: AssignmentView[];
  feedback: FeedbackView[];
  coach: boolean;
  juniors: JuniorLink[];
};

export type GameHint = { lessonId: string; line: string; fix: FixIt; trend: string | null };

type AnalysisRow = { created_at: string; result_json: Partial<SavedAnalysis> | null };

function savedFrom(rows: AnalysisRow[]): SavedAnalysis[] {
  const out: SavedAnalysis[] = [];
  for (const row of rows) {
    const r = row.result_json;
    if (!r || typeof r.mode !== 'string' || typeof r.overall !== 'number' || !Array.isArray(r.metrics)) continue;
    out.push({ mode: r.mode, view: r.view, shotType: r.shotType ?? null, overall: r.overall, metrics: r.metrics, createdAt: row.created_at });
  }
  return out;
}

/** Latest Analyse mark, the lesson it points at, and a one-line Development trend when there is one. */
export async function gameHintFor(userId: string): Promise<GameHint | null> {
  const admin = createAdminClient();
  const rows = await readRows<AnalysisRow>(
    admin.from('analysis_results').select('created_at, result_json').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(12),
  );
  const saved = savedFrom(rows);
  if (saved.length === 0) return null;
  const latest = rebuild(saved[0]);
  const weak = weakestMeasure(latest.metrics);
  if (!weak) return null;
  const mode = saved[0].mode === 'bowling' ? 'bowling' : 'batting';
  const fix = fixForMark(weak.key, mode, weak.label, weak.score);
  const trend = progressByKind(saved)[0]?.trend?.text ?? null;
  const line = trend
    ? `Your lowest ${mode} mark is ${fix.label} (${fix.score}). ${trend}`
    : `Your lowest ${mode} mark is ${fix.label} (${fix.score}).`;
  return { lessonId: fix.lessonId, line, fix, trend };
}

async function marksFor(admin: Admin, userId: string): Promise<Array<StepMark & { pathway: PathwayKey }>> {
  const rows = await readRows<{ pathway: string; tier: string; status: string }>(
    admin.from('academy_skill_marks').select('pathway, tier, status').eq('player_id', userId),
  );
  return rows.flatMap((r) => (isPathwayKey(r.pathway) && isTier(r.tier) && (r.status === 'learning' || r.status === 'secure')
    ? [{ pathway: r.pathway, tier: r.tier, status: r.status }]
    : []));
}

function pathwayViews(marks: Array<StepMark & { pathway: PathwayKey }>): PathwayView[] {
  return PATHWAYS.map((p) => {
    const mine = marks.filter((m) => m.pathway === p.key);
    const secure = pathwaySecure(mine);
    const current = currentStep(mine);
    return {
      key: p.key,
      title: p.title,
      blurb: p.blurb,
      current,
      currentLabel: TIER_LABEL[current],
      secure,
      steps: p.steps.map((step) => {
        const mark = mine.find((m) => m.tier === step.tier);
        return { ...stepDetail(step), status: mark?.status ?? 'open' };
      }),
    };
  });
}

async function assignmentsFor(admin: Admin, userId: string): Promise<AssignmentView[]> {
  const rows = await readRows<{ id: string; kind: string; lesson_id: string | null; plan: Plan | null; focus: string | null; created_at: string }>(
    admin.from('academy_assignments').select('id, kind, lesson_id, plan, focus, created_at').eq('player_id', userId).order('created_at', { ascending: false }).limit(8),
  );
  const out: AssignmentView[] = [];
  for (const r of rows) {
    if (r.kind === 'lesson') {
      const lesson = r.lesson_id ? getLesson(r.lesson_id) : undefined;
      if (lesson) out.push({ id: r.id, kind: 'lesson', title: lesson.title, detail: 'Lesson from your coach', lessonId: lesson.id, plan: null, createdAt: r.created_at });
    } else if (r.kind === 'plan' && r.plan && Array.isArray(r.plan.days)) {
      out.push({ id: r.id, kind: 'plan', title: r.focus || 'Practice plan', detail: r.plan.summary, lessonId: null, plan: r.plan, createdAt: r.created_at });
    }
  }
  return out;
}

async function feedbackFor(admin: Admin, userId: string, lessonId?: string): Promise<FeedbackView[]> {
  let query = admin.from('academy_feedback').select('lesson_id, note, focus, created_at').eq('player_id', userId);
  if (lessonId) query = query.eq('lesson_id', lessonId);
  const rows = await readRows<{ lesson_id: string; note: string; focus: string; created_at: string }>(query);
  return rows
    .map((r) => ({ lessonId: r.lesson_id, lessonTitle: getLesson(r.lesson_id)?.title ?? 'Drill', note: r.note, focus: r.focus, createdAt: r.created_at }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function isCoach(admin: Admin, userId: string): Promise<boolean> {
  const [roles, memberships] = await Promise.all([
    readRows<{ role: string }>(admin.from('user_roles').select('role').eq('user_id', userId)),
    readRows<{ role: string }>(admin.from('club_members').select('role').eq('user_id', userId).eq('is_active', true)),
  ]);
  return roles.some((r) => r.role === 'coach') || memberships.some((m) => m.role === 'coach' || m.role === 'club_admin');
}

async function juniorsFor(admin: Admin, userId: string): Promise<JuniorLink[]> {
  const links = await readRows<{
    verified_at: string | null;
    child_id: string;
    child_profiles: { id: string; first_name: string | null; last_name: string | null; date_of_birth: string | null; linked_user_id: string | null } | { id: string; first_name: string | null; last_name: string | null; date_of_birth: string | null; linked_user_id: string | null }[] | null;
  }>(admin.from('parent_child_links').select('verified_at, child_id, child_profiles ( id, first_name, last_name, date_of_birth, linked_user_id )').eq('parent_id', userId));

  const out: JuniorLink[] = [];
  for (const link of links) {
    const child = Array.isArray(link.child_profiles) ? link.child_profiles[0] : link.child_profiles;
    if (!child?.linked_user_id) continue;
    const allowed = await juniorAllowed(admin, userId, child.linked_user_id, link.verified_at, child.date_of_birth);
    if (!allowed.ok) continue;
    const name = [child.first_name, child.last_name].filter(Boolean).join(' ') || 'Your child';
    out.push({ childId: child.id, userId: child.linked_user_id, name });
  }
  return out;
}

async function juniorAllowed(admin: Admin, _parentId: string, childUserId: string, verifiedAt: string | null, dob: string | null) {
  if (!verifiedAt) return parentMayViewJunior({ verifiedLink: false, age: null, clubJunior: false, latestConsent: null });
  const [memberships, owned] = await Promise.all([
    readRows<{ is_junior: boolean | null }>(admin.from('club_members').select('is_junior').eq('user_id', childUserId).eq('is_active', true)),
    readRows<{ id: string }>(admin.from('child_profiles').select('id').eq('linked_user_id', childUserId)),
  ]);
  const childIds = owned.map((c) => c.id);
  const records = childIds.length
    ? await readRows<{ action: string; created_at: string }>(
      admin.from('consent_records').select('action, created_at').in('child_id', childIds).eq('consent_type', 'general_participation'),
    )
    : [];
  const latest = [...records].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const action: ConsentAction = latest?.action === 'withdrawn' ? 'withdrawn' : latest?.action === 'granted' ? 'granted' : null;
  return parentMayViewJunior({
    verifiedLink: true,
    age: ageOn(dob, new Date()),
    clubJunior: memberships.some((m) => m.is_junior === true),
    latestConsent: action,
  });
}

export async function loadAcademyExtras(userId: string, progress: Progress[], planTitle: string | null): Promise<AcademyExtras> {
  const admin = createAdminClient();
  const [hint, marks, assignments, feedback, coach, juniors] = await Promise.all([
    gameHintFor(userId),
    marksFor(admin, userId),
    assignmentsFor(admin, userId),
    feedbackFor(admin, userId),
    isCoach(admin, userId),
    juniorsFor(admin, userId),
  ]);
  const passed = new Set(progress.filter((p) => p.passed).map((p) => p.lessonId));
  const firstOpen = LESSONS.find((l) => !passed.has(l.id));
  const assignment = assignments[0] ?? null;
  return {
    next: chooseNext({
      fix: hint ? { label: hint.fix.label, lessonId: hint.fix.lessonId, lessonTitle: hint.fix.lessonTitle, passed: passed.has(hint.fix.lessonId) } : null,
      assignment: assignment ? { kind: assignment.kind, title: assignment.title, lessonId: assignment.lessonId } : null,
      planTitle,
      lesson: firstOpen ? { id: firstOpen.id, title: firstOpen.title } : null,
    }),
    fix: hint?.fix ?? null,
    trend: hint?.trend ?? null,
    pathways: pathwayViews(marks),
    assignments,
    feedback: feedback.slice(0, 3),
    coach,
    juniors,
  };
}

export async function lessonExtras(userId: string, lessonId: string): Promise<{ feedback: FeedbackView | null; clip: { title: string | null; url: string | null } | null }> {
  const admin = createAdminClient();
  const [feedback, clips] = await Promise.all([
    feedbackFor(admin, userId, lessonId),
    readRows<{ lesson_id: string; storage_path: string | null; title: string | null }>(
      admin.from('academy_drill_clips').select('lesson_id, storage_path, title').eq('lesson_id', lessonId),
    ),
  ]);
  const row = clips[0];
  let url: string | null = null;
  if (row?.storage_path) {
    const signed = await admin.storage.from('academy-clips').createSignedUrl(row.storage_path, 60 * 60).catch(() => null);
    url = signed?.data?.signedUrl ?? null;
  }
  return {
    feedback: feedback[0] ?? null,
    clip: row ? { title: row.title, url } : null,
  };
}

// ── Coach writes ─────────────────────────────────────────────────────────────

type Failure = { ok: false; error: string; status: number };

async function playerAllowed(admin: Admin, coachId: string, playerId: string): Promise<boolean> {
  if (playerId === coachId) return false;
  const [coachClubs, playerClubs, bookings] = await Promise.all([
    readRows<{ club_id: string; role: string }>(admin.from('club_members').select('club_id, role').eq('user_id', coachId).eq('is_active', true)),
    readRows<{ club_id: string }>(admin.from('club_members').select('club_id').eq('user_id', playerId).eq('is_active', true)),
    readRows<{ id: string }>(admin.from('coaching_bookings').select('id').eq('coach_user_id', coachId).eq('player_user_id', playerId).in('status', ['confirmed', 'completed'])),
  ]);
  const coachClubIds = new Set(coachClubs.filter((c) => c.role === 'coach' || c.role === 'club_admin').map((c) => c.club_id));
  const shared = playerClubs.some((c) => coachClubIds.has(c.club_id));
  return coachMayWorkWith({ sharedClubCoach: shared, confirmedBooking: bookings.length > 0 });
}

export async function listCoachDesk(coachId: string) {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false as const, error: 'Only a coach can use this.', status: 403 };
  const allowed = await coachPlayerIds(admin, coachId);
  const ids = [...allowed];
  const profiles = ids.length
    ? await readRows<{ id: string; full_name: string | null; display_name: string | null }>(admin.from('profiles').select('id, full_name, display_name').in('id', ids))
    : [];
  const players = ids
    .map((id) => {
      const p = profiles.find((x) => x.id === id);
      return { id, name: (p?.display_name || p?.full_name || 'Player').trim() };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const squads = await readRows<{ id: string; name: string }>(admin.from('academy_squads').select('id, name').eq('coach_id', coachId).order('created_at', { ascending: false }));
  const members = squads.length
    ? await readRows<{ squad_id: string; player_id: string }>(admin.from('academy_squad_members').select('squad_id, player_id').in('squad_id', squads.map((s) => s.id)))
    : [];
  return {
    ok: true as const,
    players,
    lessons: LESSONS.map((l) => ({ id: l.id, title: l.title, track: TRACKS.find((t) => t.key === l.track)?.title ?? l.track })),
    pathways: PATHWAYS.map((p) => ({ key: p.key, title: p.title, steps: p.steps.map((s) => ({ tier: s.tier, label: TIER_LABEL[s.tier], title: s.title })) })),
    squads: squads.map((s) => ({ id: s.id, name: s.name, playerIds: members.filter((m) => m.squad_id === s.id).map((m) => m.player_id) })),
  };
}

async function coachPlayerIds(admin: Admin, coachId: string): Promise<Set<string>> {
  const clubs = await readRows<{ club_id: string; role: string }>(admin.from('club_members').select('club_id, role').eq('user_id', coachId).eq('is_active', true));
  const clubIds = clubs.filter((c) => c.role === 'coach' || c.role === 'club_admin').map((c) => c.club_id);
  const [members, bookings] = await Promise.all([
    clubIds.length ? readRows<{ user_id: string }>(admin.from('club_members').select('user_id').in('club_id', clubIds).eq('is_active', true)) : Promise.resolve([]),
    readRows<{ player_user_id: string }>(admin.from('coaching_bookings').select('player_user_id').eq('coach_user_id', coachId).in('status', ['confirmed', 'completed'])),
  ]);
  const ids = new Set<string>();
  for (const m of members) if (m.user_id !== coachId) ids.add(m.user_id);
  for (const b of bookings) if (b.player_user_id !== coachId) ids.add(b.player_user_id);
  return ids;
}

export async function saveSquad(coachId: string, name: string, playerIds: string[]): Promise<{ ok: true; id: string } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  const clean = clip(name, 40);
  if (clean.length < 2) return { ok: false, error: 'Give the squad a short name.', status: 400 };
  const unique = [...new Set(playerIds)].slice(0, 30);
  if (unique.length === 0) return { ok: false, error: 'Pick at least one player.', status: 400 };
  for (const id of unique) {
    if (!(await playerAllowed(admin, coachId, id))) return { ok: false, error: 'You can only add players you coach.', status: 403 };
  }
  const { data, error } = await admin.from('academy_squads').insert({ coach_id: coachId, name: clean }).select('id').single();
  if (error || !data) {
    if (isMissingRelation(error)) return { ok: false, error: 'Squads are not switched on yet.', status: 503 };
    return { ok: false, error: 'Could not save the squad.', status: 500 };
  }
  const { error: memberError } = await admin.from('academy_squad_members').insert(unique.map((player_id) => ({ squad_id: data.id, player_id })));
  if (memberError) return { ok: false, error: 'Could not save the players in the squad.', status: 500 };
  return { ok: true, id: data.id as string };
}

async function resolvePlayers(admin: Admin, coachId: string, playerId: string | null, squadId: string | null): Promise<string[] | Failure> {
  if (squadId) {
    const squad = await readRows<{ id: string }>(admin.from('academy_squads').select('id').eq('id', squadId).eq('coach_id', coachId));
    if (!squad.length) return { ok: false, error: 'Squad not found.', status: 404 };
    const members = await readRows<{ player_id: string }>(admin.from('academy_squad_members').select('player_id').eq('squad_id', squadId));
    const ids = members.map((m) => m.player_id);
    if (!ids.length) return { ok: false, error: 'That squad has no players.', status: 400 };
    for (const id of ids) {
      if (!(await playerAllowed(admin, coachId, id))) return { ok: false, error: 'You can only assign to players you coach.', status: 403 };
    }
    return ids;
  }
  if (!playerId) return { ok: false, error: 'Pick a player or a squad.', status: 400 };
  if (!(await playerAllowed(admin, coachId, playerId))) return { ok: false, error: 'You can only assign to a player you coach.', status: 403 };
  return [playerId];
}

export async function assignWork(
  coachId: string,
  input: { playerId?: string | null; squadId?: string | null; kind: 'lesson' | 'plan'; lessonId?: string | null },
): Promise<{ ok: true; count: number } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  const players = await resolvePlayers(admin, coachId, input.playerId ?? null, input.squadId ?? null);
  if (!Array.isArray(players)) return players;

  if (input.kind === 'lesson') {
    const lesson = input.lessonId ? getLesson(input.lessonId) : undefined;
    if (!lesson) return { ok: false, error: 'Pick a lesson.', status: 400 };
    const { error } = await admin.from('academy_assignments').insert(players.map((player_id) => ({
      coach_id: coachId, player_id, squad_id: input.squadId ?? null, kind: 'lesson', lesson_id: lesson.id, focus: lesson.title,
    })));
    if (error) return { ok: false, error: isMissingRelation(error) ? 'Assignments are not switched on yet.' : 'Could not assign that lesson.', status: isMissingRelation(error) ? 503 : 500 };
    return { ok: true, count: players.length };
  }

  const plans = await readRows<{ plan: Plan; focus: string }>(
    admin.from('academy_plans').select('plan, focus').eq('user_id', coachId).order('created_at', { ascending: false }).limit(1),
  );
  const latest = plans[0];
  if (!latest?.plan) return { ok: false, error: 'Make a practice plan first, then send it. Or assign a lesson.', status: 400 };
  const { error } = await admin.from('academy_assignments').insert(players.map((player_id) => ({
    coach_id: coachId, player_id, squad_id: input.squadId ?? null, kind: 'plan', plan: latest.plan, focus: latest.focus,
  })));
  if (error) return { ok: false, error: isMissingRelation(error) ? 'Assignments are not switched on yet.' : 'Could not send the plan.', status: isMissingRelation(error) ? 503 : 500 };
  return { ok: true, count: players.length };
}

export async function leaveFeedback(
  coachId: string,
  input: { playerId: string; lessonId: string; note: string; focus: string },
): Promise<{ ok: true } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  if (!(await playerAllowed(admin, coachId, input.playerId))) return { ok: false, error: 'You can only leave a note for a player you coach.', status: 403 };
  const lesson = getLesson(input.lessonId);
  if (!lesson) return { ok: false, error: 'Pick a lesson.', status: 400 };
  const note = clip(input.note, 280);
  const focus = clip(input.focus, 120);
  if (note.length < 2) return { ok: false, error: 'Write a short note.', status: 400 };
  if (focus.length < 2) return { ok: false, error: 'Add one focus point.', status: 400 };
  const { error } = await admin.from('academy_feedback').insert({ coach_id: coachId, player_id: input.playerId, lesson_id: lesson.id, note, focus });
  if (error) return { ok: false, error: isMissingRelation(error) ? 'Feedback is not switched on yet.' : 'Could not save the note.', status: isMissingRelation(error) ? 503 : 500 };
  return { ok: true };
}

export async function markPathwayStep(
  coachId: string,
  input: { playerId: string; pathway: string; tier: string; status: string },
): Promise<{ ok: true; certificate: string | null } | Failure> {
  const admin = createAdminClient();
  if (!(await isCoach(admin, coachId))) return { ok: false, error: 'Only a coach can do this.', status: 403 };
  if (!isPathwayKey(input.pathway) || !isTier(input.tier)) return { ok: false, error: 'Pick a step.', status: 400 };
  if (input.status !== 'learning' && input.status !== 'secure') return { ok: false, error: 'Mark the step as learning or secure.', status: 400 };
  if (!(await playerAllowed(admin, coachId, input.playerId))) return { ok: false, error: 'You can only assess a player you coach.', status: 403 };
  const pathway = input.pathway;
  const tier = input.tier;
  const { error } = await admin.from('academy_skill_marks').upsert({
    player_id: input.playerId, pathway, tier, status: input.status, coach_id: coachId, updated_at: new Date().toISOString(),
  }, { onConflict: 'player_id,pathway,tier' });
  if (error) return { ok: false, error: isMissingRelation(error) ? 'Assessments are not switched on yet.' : 'Could not save the mark.', status: isMissingRelation(error) ? 503 : 500 };

  let certificate: string | null = null;
  if (input.status === 'secure') {
    const marks = (await marksFor(admin, input.playerId)).filter((m) => m.pathway === pathway);
    if (pathwaySecure(marks)) {
      certificate = pathwayBadge(pathway);
      const clubId = await getPrimaryClubId(input.playerId);
      if (clubId) {
        const title = pathwayByKey(pathway)?.title ?? 'pathway';
        await admin.rpc('award_badge', {
          p_user_id: input.playerId, p_badge_slug: certificate, p_club_id: clubId, p_reason: `All ${title} steps marked secure`,
        });
      }
    }
  }
  return { ok: true, certificate };
}

// ── Parent view ──────────────────────────────────────────────────────────────

export type JuniorAcademy = {
  name: string;
  level: string;
  passed: number;
  total: number;
  tracks: Array<{ title: string; done: number; total: number }>;
  plan: { title: string; summary: string } | null;
  assigned: string[];
  certificates: string[];
};

export async function juniorAcademy(parentId: string, childUserId: string): Promise<{ ok: true; view: JuniorAcademy } | Failure> {
  const admin = createAdminClient();
  const links = await readRows<{ verified_at: string | null; child_profiles: { date_of_birth: string | null; first_name: string | null; last_name: string | null; linked_user_id: string | null } | Array<{ date_of_birth: string | null; first_name: string | null; last_name: string | null; linked_user_id: string | null }> | null }>(
    admin.from('parent_child_links').select('verified_at, child_profiles ( date_of_birth, first_name, last_name, linked_user_id )').eq('parent_id', parentId),
  );
  const link = links.find((l) => {
    const child = Array.isArray(l.child_profiles) ? l.child_profiles[0] : l.child_profiles;
    return child?.linked_user_id === childUserId;
  });
  const child = link ? (Array.isArray(link.child_profiles) ? link.child_profiles[0] : link.child_profiles) : null;
  if (!link || !child) return { ok: false, error: PARENT_VIEW_MESSAGE.not_linked, status: 404 };
  const gate = await juniorAllowed(admin, parentId, childUserId, link.verified_at, child.date_of_birth);
  if (!gate.ok) return { ok: false, error: PARENT_VIEW_MESSAGE[gate.reason], status: 403 };

  const [progressRows, plans, assignments, marks, memberships] = await Promise.all([
    readRows<{ lesson_id: string; best_score: number; passed: boolean }>(admin.from('academy_progress').select('lesson_id, best_score, passed').eq('user_id', childUserId)),
    readRows<{ focus: string; plan: Plan }>(admin.from('academy_plans').select('focus, plan').eq('user_id', childUserId).order('created_at', { ascending: false }).limit(1)),
    assignmentsFor(admin, childUserId),
    marksFor(admin, childUserId),
    readRows<{ is_junior: boolean | null }>(admin.from('club_members').select('is_junior').eq('user_id', childUserId).eq('is_active', true)),
  ]);
  const progress: Progress[] = progressRows.map((r) => ({ lessonId: r.lesson_id, bestScore: r.best_score, passed: r.passed }));
  const overview = buildOverview(progress);
  const junior = memberships.length > 0 && memberships.every((m) => m.is_junior === true);
  const name = shownName([child.first_name, child.last_name].filter(Boolean).join(' '), junior);
  const passedIds = new Set(progress.filter((p) => p.passed).map((p) => p.lessonId));
  const certificates = [
    ...TRACKS.filter((t) => LESSONS.filter((l) => l.track === t.key).every((l) => passedIds.has(l.id))).map((t) => t.title),
    ...(TRACKS.every((t) => LESSONS.filter((l) => l.track === t.key).every((l) => passedIds.has(l.id))) ? ['Academy Graduate'] : []),
    ...PATHWAYS.filter((p) => pathwaySecure(marks.filter((m) => m.pathway === p.key))).map((p) => `${p.title} pathway`),
  ];
  const plan = plans[0];
  return {
    ok: true,
    view: {
      name,
      level: overview.level.title,
      passed: overview.level.passed,
      total: overview.level.total,
      tracks: overview.tracks.map((t) => ({ title: t.title, done: t.done, total: t.total })),
      plan: plan?.plan ? { title: plan.focus, summary: plan.plan.summary } : null,
      assigned: assignments.slice(0, 4).map((a) => a.title),
      certificates,
    },
  };
}

export async function progressSnapshot(userId: string, progress: Progress[], plan: (Plan & { focus: string }) | null) {
  const extras = await loadAcademyExtras(userId, progress, plan?.focus ?? null);
  const passed = progress.filter((p) => p.passed).length;
  const certificates = [
    ...extras.pathways.filter((p) => p.secure).map((p) => `${p.title} pathway`),
  ];
  return { ...extras, passed, plan, certificates };
}
