// Server loaders for report routes. Access is checked here before any PDF is built.

import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { coachAccess } from '@/lib/launch/rules';
import { ukToday } from '@/lib/utils/uk-date';
import { parseSessionParam } from '@/lib/analysis/session';
import { loadSession } from '@/lib/analysis/session-server';
import { ballDetailOf } from '@/lib/analysis/session-detail';
import { oneFixOf } from '@/lib/coach/simple-read';
import { readSession } from '@/lib/net-lab/service';
import type { SupabaseClient } from '@supabase/supabase-js';
import { CONFIRMED_COACH_BOOKING_STATUSES, coachMaySeeStudent, ownOrDeny, parentMaySeeChild, squadPlayersFromBookings, stillsAllowed, stillsJuniorFromLock, wellnessReportAccess, type Access } from './access';
import { analysisReport, keyStillOf, measureOnStill, netLabReport, parentReport, progressReport, squadReport, stillsForReport, type ProgressClip, type SquadRow } from './builders';
import { clipsFromRows } from './clips';
import { sessionClipsOf, sessionProgressOf, sessionProgressReport } from './session-progress';
import { STILL_KEYS, STILLS_BUCKET, stillsOf, type StillKey } from './stills';
import { dayLabel } from './text';
import type { ReportDoc, ReportStill } from './model';
import { WELLNESS_WINDOW_DAYS, wellnessReport, type WellnessCheckIn, type WellnessRecoveryDay } from './wellness';
import { lastDays } from '@/lib/wellness/trend';

type Admin = ReturnType<typeof createAdminClient>;

async function displayName(admin: Admin, userId: string): Promise<string> {
  const { data } = await admin.from('profiles').select('full_name, display_name').eq('id', userId).maybeSingle();
  return ((data?.display_name as string | null) || (data?.full_name as string | null) || 'Player');
}

async function juniorAndPhoto(admin: Admin, userId: string): Promise<{ junior: boolean | null; photoConsent: boolean | null }> {
  const lock = await accountLockFor(admin, userId);
  const { data } = await admin.from('child_profiles').select('photo_consent').eq('linked_user_id', userId).maybeSingle();
  return { junior: stillsJuniorFromLock(lock), photoConsent: (data?.photo_consent as boolean | null) ?? null };
}

async function coachFacts(admin: Admin, coachId: string, playerId: string) {
  const [{ data: dbs }, { count }, lock] = await Promise.all([
    admin.from('dbs_checks').select('status, expiry_date').eq('user_id', coachId),
    admin.from('coaching_bookings').select('id', { count: 'exact', head: true }).eq('coach_user_id', coachId).eq('player_user_id', playerId).in('status', ['confirmed', 'completed']),
    accountLockFor(admin, playerId),
  ]);
  return {
    hasBooking: (count ?? 0) > 0,
    playerJunior: lock.junior,
    coachAccess: coachAccess((dbs ?? []) as Array<{ status: string; expiry_date: string | null }>, ukToday()),
  };
}

async function parentLink(admin: Admin, parentId: string, childId: string) {
  const { data } = await admin.from('parent_child_links').select('verified_at, child_profiles ( id, first_name, linked_user_id, photo_consent )').eq('parent_id', parentId).eq('child_id', childId).maybeSingle();
  const child = data ? ((Array.isArray(data.child_profiles) ? data.child_profiles[0] : data.child_profiles) as { id: string; first_name: string; linked_user_id: string | null; photo_consent: boolean | null } | null) : null;
  return { verified: !!data?.verified_at, child };
}

async function poseRows(admin: Admin, userId: string) {
  const { data } = await admin.from('analysis_results').select('id, created_at, analysis_type, result_json, coaching_paragraph, session_id').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(80);
  return clipsFromRows((data ?? []) as Array<{ id: string; created_at: string; result_json: unknown; coaching_paragraph: string | null; session_id?: string | null }>);
}

async function stillBytes(admin: Admin, json: unknown, allow: boolean): Promise<Partial<Record<StillKey, Uint8Array | null>>> {
  const empty: Partial<Record<StillKey, Uint8Array | null>> = {};
  if (!allow) return empty;
  const saved = stillsOf(json);
  if (!saved) return empty;
  const read = async (path: string | null | undefined) => {
    if (!path) return null;
    try {
      const { data } = await admin.storage.from(STILLS_BUCKET).download(path);
      if (!data) return null;
      return new Uint8Array(await data.arrayBuffer());
    } catch { return null; }
  };
  const out: Partial<Record<StillKey, Uint8Array | null>> = {};
  for (const key of STILL_KEYS) out[key] = await read(saved[key]);
  return out;
}

async function keyStillBytes(admin: Admin, json: unknown, allow: boolean, mode?: string | null): Promise<ReportStill> {
  const files = await stillBytes(admin, json, allow);
  return keyStillOf(json, files, mode);
}

export async function loadAnalysisReport(opts: {
  viewerId: string;
  supabase: SupabaseClient;
  sessionParam: string;
  ballId?: string | null;
}): Promise<{ access: Access; doc?: ReportDoc }> {
  const admin = createAdminClient();
  const loaded = await loadSession(opts.supabase, opts.viewerId, opts.sessionParam);
  if (!loaded) {
    // Parent path: session RLS does not open parent reads, so try a verified link after we know the owner.
    const parsed = parseSessionParam(opts.sessionParam);
    if (!parsed) return { access: { ok: false, status: 404, error: 'That report was not found.' } };
    return { access: { ok: false, status: 404, error: 'That report was not found.' } };
  }
  let access: Access = ownOrDeny(opts.viewerId, loaded.ownerId);
  let viewer: 'player' | 'coach' | 'parent' = 'player';
  if (!access.ok && loaded.viewer === 'coach') {
    const facts = await coachFacts(admin, opts.viewerId, loaded.ownerId);
    access = coachMaySeeStudent({ coachId: opts.viewerId, playerId: loaded.ownerId, ...facts });
    viewer = 'coach';
  }
  if (!access.ok) return { access };
  const ball = (opts.ballId && loaded.rows.find((r) => r.id === opts.ballId)) || loaded.rows[loaded.rows.length - 1] || loaded.rows[0];
  if (!ball) return { access: { ok: false, status: 404, error: 'That report was not found.' } };
  const detail = ballDetailOf(ball, 1);
  const json = ball.result_json;
  const photo = await juniorAndPhoto(admin, loaded.ownerId);
  const allowStills = stillsAllowed({ junior: photo.junior, photoConsent: photo.photoConsent, viewer });
  const files = await stillBytes(admin, json, allowStills);
  const weakestKey = detail.metrics.find((m) => m.label === detail.weakest)?.key ?? null;
  const stills = stillsForReport(json, files, { oneFix: detail.fix ?? oneFixOf(ball), highlight: detail.weakest, metricKey: weakestKey, mode: (json && typeof json === 'object' ? (json as { mode?: string }).mode : null) ?? loaded.session.mode });
  const notes = await admin.from('ball_coach_notes').select('note_text').eq('analysis_result_id', ball.id).limit(10);
  const r = json && typeof json === 'object' ? (json as { mode?: string; view?: string; shotType?: string; overall?: number; speed_kph?: number }) : {};
  const others = loaded.rows.filter((row) => row.id !== ball.id).map((row) => ballDetailOf(row, 1).mark).filter((m): m is number => typeof m === 'number');
  const ordered = [...loaded.rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const index = ordered.findIndex((row) => row.id === ball.id);
  const previous = index > 0 ? ordered[index - 1] : null;
  const previousFix = previous ? (ballDetailOf(previous, 1).fix ?? oneFixOf(previous)) : null;
  const doc = analysisReport({
      playerName: await displayName(admin, loaded.ownerId),
      createdAt: ball.created_at,
      mode: r.mode ?? loaded.session.mode,
      view: r.view ?? null,
      shot: detail.shot,
      overall: detail.mark,
      speedKph: detail.speedKph,
      oneFix: detail.fix ?? oneFixOf(ball),
      metrics: detail.metrics.map((m) => ({ key: m.key, label: m.label, score: m.score, excused: m.excused, value: m.value, unit: m.unit, ideal: m.ideal ?? null, confidence: m.confidence ?? null, readFrom: m.readFrom ?? undefined })),
      ownAverage: others.length ? others.reduce((a, b) => a + b, 0) / others.length : null,
      previousFix,
      clipId: ball.id,
      coachNotes: ((notes.data ?? []) as Array<{ note_text: string | null }>).map((n) => n.note_text).filter((t): t is string => !!t),
      stills: stills.items,
      stillsSaved: stills.saved && allowStills,
    });
  doc.confidential = photo.junior !== false;
  return { access, doc };
}

export async function loadProgressReport(opts: { viewerId: string; playerId?: string | null }): Promise<{ access: Access; doc?: ReportDoc }> {
  const admin = createAdminClient();
  const playerId = opts.playerId || opts.viewerId;
  let access: Access = ownOrDeny(opts.viewerId, playerId);
  if (!access.ok) {
    const facts = await coachFacts(admin, opts.viewerId, playerId);
    access = coachMaySeeStudent({ coachId: opts.viewerId, playerId, ...facts });
  }
  if (!access.ok) return { access };
  const clips = await poseRows(admin, playerId);
  const photo = await juniorAndPhoto(admin, playerId);
  const viewer: 'player' | 'coach' = opts.viewerId === playerId ? 'player' : 'coach';
  const allowStills = stillsAllowed({ junior: photo.junior, photoConsent: photo.photoConsent, viewer });
  const speeds = clips.map((c) => {
    const json = c.result_json && typeof c.result_json === 'object' ? (c.result_json as { speed_kph?: number }) : null;
    return { ...c, speedKph: typeof json?.speed_kph === 'number' ? json.speed_kph : null };
  });
  const latest = speeds[0];
  const best = [...speeds].sort((a, b) => b.overall - a.overall)[0];
  const latestStill = latest ? { ...(await keyStillBytes(admin, latest.result_json, allowStills, latest.mode)), measure: measureOnStill('Ball on bat', latest.metrics) } : null;
  const bestStill = best ? { ...(await keyStillBytes(admin, best.result_json, allowStills, best.mode)), measure: measureOnStill('Ball on bat', best.metrics) } : null;
  const filmed = [...speeds].reverse();
  const stripClips = filmed.slice(-8);
  const contactStills = [];
  for (const clip of stripClips) {
    const still = await keyStillBytes(admin, clip.result_json, allowStills, clip.mode);
    contactStills.push({ ...still, caption: `Mark ${Math.round(clip.overall)}. ${dayLabel(clip.createdAt)}`, measure: measureOnStill(still.label, clip.metrics) });
  }
  const doc = progressReport({ playerName: await displayName(admin, playerId), clips: speeds as ProgressClip[], bestStill, latestStill, contactStills });
  doc.confidential = photo.junior !== false;
  return { access, doc };
}

export async function loadNetLabReport(opts: { viewerId: string; supabase: SupabaseClient; sessionId: string }): Promise<{ access: Access; doc?: ReportDoc }> {
  const result = await readSession(opts.supabase, opts.viewerId, opts.sessionId);
  if (!result.ok) return { access: { ok: false, status: result.status === 404 ? 404 : 403, error: result.error } };
  const admin = createAdminClient();
  const photo = await juniorAndPhoto(admin, opts.viewerId);
  const doc = netLabReport({ playerName: await displayName(admin, opts.viewerId), session: result.data.session });
  doc.confidential = photo.junior !== false;
  return { access: { ok: true, subjectId: opts.viewerId }, doc };
}

export async function loadSquadReport(opts: { viewerId: string }): Promise<{ access: Access; doc?: ReportDoc }> {
  const admin = createAdminClient();
  const { data: profile } = await admin.from('coach_profiles').select('id').eq('user_id', opts.viewerId).limit(1);
  if (!((profile ?? []) as unknown[]).length) return { access: { ok: false, status: 403, error: 'This is for coaches.' } };
  const [{ data: dbs }, { data: bookings }] = await Promise.all([
    admin.from('dbs_checks').select('status, expiry_date').eq('user_id', opts.viewerId),
    admin.from('coaching_bookings').select('player_user_id, status').eq('coach_user_id', opts.viewerId).in('status', [...CONFIRMED_COACH_BOOKING_STATUSES]),
  ]);
  const accessLevel = coachAccess((dbs ?? []) as Array<{ status: string; expiry_date: string | null }>, ukToday());
  const students = squadPlayersFromBookings((bookings ?? []) as Array<{ player_user_id: string; status: string }>);
  const rows: SquadRow[] = [];
  for (const { playerId: id, sessions } of students) {
    const lock = await accountLockFor(admin, id);
    const blocked = lock.junior && accessLevel === 'limited';
    const clips = blocked ? [] : await poseRows(admin, id);
    const groups = clips.length ? (await import('@/lib/analysis/compare')).progressByKind(clips) : [];
    const latest = groups[0];
    const sessionIds = [...new Set(clips.map((c) => c.sessionId || c.createdAt.slice(0, 10)))];
    const sessionMark = (sid: string) => {
      const group = clips.filter((c) => (c.sessionId || c.createdAt.slice(0, 10)) === sid);
      return group.length ? group.reduce((a, c) => a + c.overall, 0) / group.length : null;
    };
    const latestSession = sessionIds[0] ? sessionMark(sessionIds[0]) : null;
    const previousSession = sessionIds[1] ? sessionMark(sessionIds[1]) : null;
    const marks = blocked ? [] : [...sessionIds].reverse().map((sid) => sessionMark(sid)).filter((m): m is number => m != null).map((m) => Math.round(m)).slice(-6);
    rows.push({
      name: await displayName(admin, id),
      junior: lock.junior,
      sessions,
      mark: blocked ? null : latestSession == null ? latest?.overall ?? null : Math.round(latestSession),
      trend: blocked ? null : latest?.trend?.direction ?? null,
      oneFix: blocked ? null : clips[0]?.oneFix ?? null,
      blocked,
      change: blocked || latestSession == null || previousSession == null ? null : Math.round(latestSession - previousSession),
      marks,
    });
  }
  return { access: { ok: true, subjectId: opts.viewerId }, doc: squadReport({ coachName: await displayName(admin, opts.viewerId), rows }) };
}

export async function loadParentReport(opts: { viewerId: string; childId: string }): Promise<{ access: Access; doc?: ReportDoc }> {
  const admin = createAdminClient();
  const link = await parentLink(admin, opts.viewerId, opts.childId);
  const access = parentMaySeeChild({ parentId: opts.viewerId, childId: opts.childId, verified: link.verified, linkedUserId: link.child?.linked_user_id ?? null });
  if (!access.ok) return { access };
  const clips = await poseRows(admin, access.subjectId);
  return { access, doc: parentReport({ childFirstName: link.child?.first_name ?? 'Junior', clips, latestFix: clips[0]?.oneFix ?? null }) };
}

export async function loadSessionProgressReport(opts: {
  viewerId: string;
  supabase: SupabaseClient;
  sessionParam: string;
  childId?: string | null;
}): Promise<{ access: Access; doc?: ReportDoc; progress?: ReturnType<typeof sessionProgressOf> }> {
  const admin = createAdminClient();
  let ownerId: string | null = null;
  let currentId: string | null = null;
  let playerName = 'Player';

  if (opts.childId) {
    const link = await parentLink(admin, opts.viewerId, opts.childId);
    const access = parentMaySeeChild({ parentId: opts.viewerId, childId: opts.childId, verified: link.verified, linkedUserId: link.child?.linked_user_id ?? null });
    if (!access.ok) return { access };
    ownerId = access.subjectId;
    playerName = link.child?.first_name ?? 'Junior';
    const parsed = parseSessionParam(opts.sessionParam);
    if (parsed?.kind === 'ball') currentId = parsed.id;
    else if (parsed?.kind === 'session') {
      const { data } = await admin.from('analysis_results').select('id').eq('user_id', ownerId).eq('session_id', parsed.id).order('created_at', { ascending: false }).limit(1);
      currentId = ((data ?? [])[0] as { id?: string } | undefined)?.id ?? null;
    }
  } else {
    const loaded = await loadSession(opts.supabase, opts.viewerId, opts.sessionParam);
    if (!loaded) return { access: { ok: false, status: 404, error: 'That report was not found.' } };
    ownerId = loaded.ownerId;
    currentId = loaded.rows[loaded.rows.length - 1]?.id ?? loaded.rows[0]?.id ?? null;
    let access: Access = ownOrDeny(opts.viewerId, ownerId);
    if (!access.ok) {
      const facts = await coachFacts(admin, opts.viewerId, ownerId);
      access = coachMaySeeStudent({ coachId: opts.viewerId, playerId: ownerId, ...facts });
    }
    if (!access.ok) return { access };
    playerName = await displayName(admin, ownerId);
  }

  const clips = await poseRows(admin, ownerId);
  const progress = sessionProgressOf(clips, currentId);
  const grouped = sessionClipsOf(clips, currentId);
  const photo = await juniorAndPhoto(admin, ownerId);
  const viewer: 'player' | 'coach' | 'parent' = opts.childId ? 'parent' : opts.viewerId === ownerId ? 'player' : 'coach';
  const allowStills = stillsAllowed({ junior: photo.junior, photoConsent: photo.photoConsent, viewer });
  const currentStill = progress ? await keyStillBytes(admin, progress.current.result_json, allowStills, progress.current.mode) : null;
  const previousStill = progress?.previous ? await keyStillBytes(admin, progress.previous.result_json, allowStills, progress.previous.mode) : null;
  const thumbs: ReportStill[] = [];
  if (progress) {
    for (const clip of progress.clips) thumbs.push(await keyStillBytes(admin, clip.result_json, allowStills, clip.mode));
  }
  const session = grouped?.current ?? [];
  const bestClip = [...session].sort((a, b) => b.overall - a.overall)[0];
  const worstClip = [...session].sort((a, b) => a.overall - b.overall)[0];
  const bestStill = bestClip ? { ...(await keyStillBytes(admin, bestClip.result_json, allowStills, bestClip.mode)), measure: measureOnStill('Ball on bat', bestClip.metrics) } : null;
  const worstStill = worstClip ? { ...(await keyStillBytes(admin, worstClip.result_json, allowStills, worstClip.mode)), measure: measureOnStill('Ball on bat', worstClip.metrics) } : null;
  return {
    access: { ok: true, subjectId: ownerId },
    progress,
    doc: (() => {
      const doc = sessionProgressReport({ playerName, progress, previousStill, currentStill, thumbs, sessionClips: grouped?.current, previousSessionClips: grouped?.previous, bestStill, worstStill });
      doc.confidential = photo.junior !== false;
      return doc;
    })(),
  };
}

async function wellnessRows(admin: Admin, userId: string, from: string, to: string) {
  const [{ data: checks }, { data: recovery }, { data: ticks }, { data: clips }] = await Promise.all([
    admin.from('wellness_readiness').select('check_date, sleep, mood, soreness, stress').eq('user_id', userId).gte('check_date', from).lte('check_date', to).order('check_date'),
    admin.from('wellness_recovery').select('log_date, soreness').eq('user_id', userId).gte('log_date', from).lte('log_date', to),
    admin.from('wellness_checklist_ticks').select('check_date').eq('user_id', userId).gte('check_date', from).lte('check_date', to),
    admin.from('analysis_results').select('created_at').eq('user_id', userId).eq('analysis_type', 'pose').gte('created_at', `${from}T00:00:00Z`).lte('created_at', `${to}T23:59:59Z`),
  ]);
  const checkIns: WellnessCheckIn[] = ((checks ?? []) as Array<{ check_date: string; sleep: number; mood: number; soreness: number; stress: number }>).map((r) => ({
    date: r.check_date, sleep: r.sleep, mood: r.mood, soreness: r.soreness, stress: r.stress,
  }));
  const recoveryRows: WellnessRecoveryDay[] = ((recovery ?? []) as Array<{ log_date: string; soreness: number | null }>).map((r) => ({ date: r.log_date, soreness: r.soreness }));
  const trainingDays = [...new Set(((clips ?? []) as Array<{ created_at: string }>).map((r) => r.created_at.slice(0, 10)))];
  return { checkIns, recovery: recoveryRows, routineTicks: (ticks ?? []).length, trainingDays };
}

export async function loadWellnessReport(opts: { viewerId: string; childId?: string | null }): Promise<{ access: Access; doc?: ReportDoc; hasData?: boolean }> {
  const admin = createAdminClient();
  const today = ukToday();
  const from = lastDays(today, WELLNESS_WINDOW_DAYS * 2)[0];
  let subjectId = opts.viewerId;
  let reader: 'player' | 'guardian' = 'player';
  let name = await displayName(admin, opts.viewerId);
  const viewerLock = await accountLockFor(admin, opts.viewerId);
  const { data: coachProfile } = await admin.from('coach_profiles').select('id').eq('user_id', opts.viewerId).limit(1);
  const viewerIsCoach = ((coachProfile ?? []) as unknown[]).length > 0;

  if (opts.childId) {
    const link = await parentLink(admin, opts.viewerId, opts.childId);
    const parent = parentMaySeeChild({ parentId: opts.viewerId, childId: opts.childId, verified: link.verified, linkedUserId: link.child?.linked_user_id ?? null });
    if (!parent.ok) return { access: parent };
    subjectId = parent.subjectId;
    const childLock = await accountLockFor(admin, subjectId);
    const access = wellnessReportAccess({
      viewerId: opts.viewerId,
      subjectId,
      subjectJunior: childLock.junior,
      viewerIsCoach: false,
      parentVerified: true,
    });
    if (!access.ok) return { access };
    reader = 'guardian';
    name = link.child?.first_name ?? 'Junior';
  } else {
    const access = wellnessReportAccess({
      viewerId: opts.viewerId,
      subjectId: opts.viewerId,
      subjectJunior: viewerLock.junior,
      viewerIsCoach,
      parentVerified: false,
    });
    if (!access.ok) return { access };
  }

  const subjectLock = await accountLockFor(admin, subjectId);
  const split = lastDays(today, WELLNESS_WINDOW_DAYS)[0];
  const all = await wellnessRows(admin, subjectId, from, today);
  const current = {
    checkIns: all.checkIns.filter((r) => r.date >= split),
    recovery: all.recovery.filter((r) => r.date >= split),
    trainingDays: all.trainingDays.filter((d) => d >= split),
  };
  const previous = {
    checkIns: all.checkIns.filter((r) => r.date < split),
    recovery: all.recovery.filter((r) => r.date < split),
    trainingDays: all.trainingDays.filter((d) => d < split),
  };
  const { count: currentTicks } = await admin.from('wellness_checklist_ticks').select('check_date', { count: 'exact', head: true }).eq('user_id', subjectId).gte('check_date', split).lte('check_date', today);
  const { count: previousTicks } = await admin.from('wellness_checklist_ticks').select('check_date', { count: 'exact', head: true }).eq('user_id', subjectId).gte('check_date', from).lt('check_date', split);
  const doc = wellnessReport({
    playerName: name,
    today,
    junior: subjectLock.junior,
    reader,
    checkIns: current.checkIns,
    previousCheckIns: previous.checkIns,
    recovery: current.recovery,
    previousRecovery: previous.recovery,
    routineTicks: currentTicks ?? 0,
    previousRoutineTicks: previousTicks ?? 0,
    trainingDays: current.trainingDays,
    previousTrainingDays: previous.trainingDays,
  });
  doc.confidential = subjectLock.junior;
  return { access: { ok: true, subjectId }, doc, hasData: current.checkIns.length > 0 || current.recovery.length > 0 };
}
