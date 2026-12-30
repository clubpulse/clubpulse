// Render every applicable PDF for one user id into a local folder, using the same builders as the app.
// Usage: npx tsx scripts/reports/render-for-user.ts <user-id> [out-dir]
// Reads via the Supabase service role from NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
// Refuses the staging project. Do not commit the output folder. Do not run this from the reports branch against production.

import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { progressByKind } from '../../src/lib/analysis/compare';
import { ballDetailOf } from '../../src/lib/analysis/session-detail';
import { oneFixOf } from '../../src/lib/coach/simple-read';
import { coachAccess } from '../../src/lib/launch/rules';
import { toBall, toSession, type BallRow, type Hand, type SessionRow } from '../../src/lib/net-lab/model';
import { stillsAllowed } from '../../src/lib/reports/access';
import { analysisReport, keyStillOf, netLabReport, parentReport, progressReport, squadReport, stillsForReport, type SquadRow } from '../../src/lib/reports/builders';
import { clipsFromRows } from '../../src/lib/reports/clips';
import { renderReportPdf } from '../../src/lib/reports/document';
import { sessionProgressOf, sessionProgressReport } from '../../src/lib/reports/session-progress';
import { STILL_KEYS, STILLS_BUCKET, stillsOf, type StillKey } from '../../src/lib/reports/stills';
import { fileSafe } from '../../src/lib/reports/text';
import { ukToday } from '../../src/lib/utils/uk-date';
import type { ReportDoc, ReportStill } from '../../src/lib/reports/model';
import type { ProgressClip } from '../../src/lib/reports/session-progress';

export const STAGING = 'setoryyizfqdfdpswpwl';
export const PRODUCTION = 'nzdejcuvqpebmcqahups';

type Admin = SupabaseClient;
type PoseRow = { id: string; created_at: string; result_json: unknown; coaching_paragraph: string | null; session_id?: string | null };

export function usage(): string {
  return 'Usage: npx tsx scripts/reports/render-for-user.ts <user-id> [out-dir]';
}

export function refuseEnv(url: string, key: string): string | null {
  if (!url || !key) return 'Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.';
  if (url.includes(STAGING)) return 'Refusing to run against staging.';
  if (!url.includes(PRODUCTION)) return 'This script reads production only.';
  return null;
}

async function displayName(admin: Admin, userId: string): Promise<string> {
  const { data } = await admin.from('profiles').select('full_name, display_name').eq('id', userId).maybeSingle();
  return ((data?.display_name as string | null) || (data?.full_name as string | null) || 'Player');
}

async function poseRows(admin: Admin, userId: string): Promise<{ rows: PoseRow[]; clips: ProgressClip[] }> {
  const { data } = await admin.from('analysis_results').select('id, created_at, result_json, coaching_paragraph, session_id').eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(80);
  const rows = (data ?? []) as PoseRow[];
  return { rows, clips: clipsFromRows(rows) };
}

async function stillBytes(admin: Admin, json: unknown, allow: boolean): Promise<Partial<Record<StillKey, Uint8Array | null>>> {
  if (!allow) return {};
  const saved = stillsOf(json);
  if (!saved) return {};
  const out: Partial<Record<StillKey, Uint8Array | null>> = {};
  for (const key of STILL_KEYS) {
    const path = saved[key];
    if (!path) { out[key] = null; continue; }
    try {
      const { data } = await admin.storage.from(STILLS_BUCKET).download(path);
      out[key] = data ? new Uint8Array(await data.arrayBuffer()) : null;
    } catch {
      out[key] = null;
    }
  }
  return out;
}

async function photoFor(admin: Admin, userId: string): Promise<{ junior: boolean; photoConsent: boolean | null }> {
  const [{ data: child }, { data: member }] = await Promise.all([
    admin.from('child_profiles').select('photo_consent').eq('linked_user_id', userId).maybeSingle(),
    admin.from('club_members').select('is_junior').eq('user_id', userId).eq('is_active', true).limit(1),
  ]);
  const junior = ((member ?? []) as Array<{ is_junior: boolean | null }>).some((m) => m.is_junior) || !!child;
  return { junior, photoConsent: (child?.photo_consent as boolean | null) ?? null };
}

async function writePdf(outDir: string, filename: string, doc: ReportDoc) {
  writeFileSync(join(outDir, filename), await renderReportPdf(doc));
  console.log(filename);
}

async function analysisDoc(admin: Admin, userId: string, name: string, rows: PoseRow[], allowStills: boolean): Promise<ReportDoc> {
  const latest = rows[0];
  if (!latest) {
    return analysisReport({
      playerName: name, createdAt: new Date().toISOString(), mode: null, view: null, shot: null, overall: null, speedKph: null,
      oneFix: null, metrics: [], coachNotes: [], stills: [], stillsSaved: false,
    });
  }
  const detail = ballDetailOf(latest, 1);
  const json = latest.result_json && typeof latest.result_json === 'object' ? (latest.result_json as { mode?: string; view?: string }) : {};
  const files = await stillBytes(admin, latest.result_json, allowStills);
  const stills = stillsForReport(latest.result_json, files, { oneFix: detail.fix ?? oneFixOf(latest), highlight: detail.weakest });
  const notes = await admin.from('ball_coach_notes').select('note_text').eq('analysis_result_id', latest.id).limit(10);
  return analysisReport({
    playerName: name,
    createdAt: latest.created_at,
    mode: json.mode ?? null,
    view: json.view ?? null,
    shot: detail.shot,
    overall: detail.mark,
    speedKph: detail.speedKph,
    oneFix: detail.fix ?? oneFixOf(latest),
    metrics: detail.metrics.map((m) => ({ label: m.label, score: m.score })),
    coachNotes: ((notes.data ?? []) as Array<{ note_text: string | null }>).map((n) => n.note_text).filter((t): t is string => !!t),
    stills: stills.items,
    stillsSaved: stills.saved && allowStills,
  });
}

async function progressDoc(admin: Admin, name: string, rows: PoseRow[], clips: ProgressClip[], allowStills: boolean): Promise<ReportDoc> {
  const speeds = clips.map((c) => {
    const json = c.result_json && typeof c.result_json === 'object' ? (c.result_json as { speed_kph?: number }) : null;
    return { ...c, speedKph: typeof json?.speed_kph === 'number' ? json.speed_kph : null };
  });
  const latest = speeds[0];
  const best = [...speeds].sort((a, b) => b.overall - a.overall)[0];
  const latestRow = latest ? rows.find((r) => r.id === latest.id) : null;
  const bestRow = best ? rows.find((r) => r.id === best.id) : null;
  const latestStill = latestRow ? keyStillOf(latestRow.result_json, await stillBytes(admin, latestRow.result_json, allowStills), latest?.mode) : null;
  const bestStill = bestRow ? keyStillOf(bestRow.result_json, await stillBytes(admin, bestRow.result_json, allowStills), best?.mode) : null;
  return progressReport({ playerName: name, clips: speeds, bestStill, latestStill });
}

async function sessionDoc(admin: Admin, name: string, clips: ProgressClip[], allowStills: boolean): Promise<ReportDoc> {
  const progress = clips[0] ? sessionProgressOf(clips, clips[0].id) : null;
  const currentStill = progress ? keyStillOf(progress.current.result_json, await stillBytes(admin, progress.current.result_json, allowStills), progress.current.mode) : null;
  const previousStill = progress?.previous ? keyStillOf(progress.previous.result_json, await stillBytes(admin, progress.previous.result_json, allowStills), progress.previous.mode) : null;
  const thumbs: ReportStill[] = [];
  if (progress) {
    for (const clip of progress.clips) thumbs.push(keyStillOf(clip.result_json, await stillBytes(admin, clip.result_json, allowStills), clip.mode));
  }
  return sessionProgressReport({ playerName: name, progress, previousStill, currentStill, thumbs });
}

async function netLabDoc(admin: Admin, userId: string, name: string): Promise<ReportDoc> {
  const { data: net } = await admin.from('net_lab_sessions').select('id, over_choice, handedness, camera_end, started_at, ends_at').eq('user_id', userId).order('started_at', { ascending: false }).limit(1);
  const row = (net ?? [])[0] as SessionRow | undefined;
  if (!row) return netLabReport({ playerName: name, session: null });
  const { data: balls } = await admin.from('net_lab_balls').select('id, session_id, ball_index, analysis_state, ball_speed_kph, shot_speed_kph, line, length, projected_runs, runs, is_wicket, wagon_deg, tracker_note, uploaded_at').eq('session_id', row.id).order('ball_index');
  const hand = (row.handedness === 'LHB' ? 'LHB' : 'RHB') as Hand;
  const mapped = ((balls ?? []) as BallRow[]).map((b) => toBall(b, hand, null)).filter((b): b is NonNullable<typeof b> => !!b);
  return netLabReport({ playerName: name, session: toSession(row, mapped) });
}

async function squadDoc(admin: Admin, userId: string, name: string): Promise<ReportDoc | null> {
  const { data: profile } = await admin.from('coach_profiles').select('id').eq('user_id', userId).limit(1);
  if (!((profile ?? []) as unknown[]).length) return null;
  const [{ data: dbs }, { data: bookings }] = await Promise.all([
    admin.from('dbs_checks').select('status, expiry_date').eq('user_id', userId),
    admin.from('coaching_bookings').select('player_user_id, status').eq('coach_user_id', userId).neq('status', 'cancelled'),
  ]);
  const accessLevel = coachAccess((dbs ?? []) as Array<{ status: string; expiry_date: string | null }>, ukToday());
  const ids = [...new Set(((bookings ?? []) as Array<{ player_user_id: string }>).map((b) => b.player_user_id))];
  const { data: members } = ids.length
    ? await admin.from('club_members').select('user_id, is_junior').in('user_id', ids).eq('is_active', true)
    : { data: [] };
  const juniors = new Set(((members ?? []) as Array<{ user_id: string; is_junior: boolean | null }>).filter((m) => m.is_junior).map((m) => m.user_id));
  const rows: SquadRow[] = [];
  for (const id of ids) {
    const junior = juniors.has(id);
    const blocked = junior && accessLevel === 'limited';
    const clips = blocked ? [] : (await poseRows(admin, id)).clips;
    const groups = clips.length ? progressByKind(clips) : [];
    const latest = groups[0];
    rows.push({
      name: await displayName(admin, id),
      junior,
      sessions: ((bookings ?? []) as Array<{ player_user_id: string }>).filter((b) => b.player_user_id === id).length,
      mark: blocked ? null : latest?.overall ?? null,
      trend: blocked ? null : latest?.trend?.direction ?? null,
      oneFix: blocked ? null : clips[0]?.oneFix ?? null,
      blocked,
    });
  }
  return squadReport({ coachName: name, rows });
}

async function main() {
  const userId = process.argv[2];
  const outDir = process.argv[3] ?? join(process.cwd(), 'tmp', 'reports', userId ?? 'unknown');
  if (!userId) {
    console.error(usage());
    process.exit(1);
  }
  const refused = refuseEnv(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', process.env.SUPABASE_SERVICE_ROLE_KEY ?? '');
  if (refused) {
    console.error(refused);
    process.exit(1);
  }

  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL as string, process.env.SUPABASE_SERVICE_ROLE_KEY as string, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  mkdirSync(outDir, { recursive: true });

  const name = await displayName(admin, userId);
  const { rows, clips } = await poseRows(admin, userId);
  const photo = await photoFor(admin, userId);
  const allowOwnStills = stillsAllowed({ junior: photo.junior, photoConsent: photo.photoConsent, viewer: 'player' });

  await writePdf(outDir, 'analysis.pdf', await analysisDoc(admin, userId, name, rows, allowOwnStills));
  await writePdf(outDir, 'progress.pdf', await progressDoc(admin, name, rows, clips, allowOwnStills));
  await writePdf(outDir, 'session-progress.pdf', await sessionDoc(admin, name, clips, allowOwnStills));
  await writePdf(outDir, 'net-lab.pdf', await netLabDoc(admin, userId, name));

  const squad = await squadDoc(admin, userId, name);
  if (squad) await writePdf(outDir, 'squad.pdf', squad);

  const { data: links } = await admin.from('parent_child_links').select('verified_at, child_profiles ( id, first_name, linked_user_id, photo_consent )').eq('parent_id', userId).not('verified_at', 'is', null);
  for (const link of links ?? []) {
    const child = (Array.isArray(link.child_profiles) ? link.child_profiles[0] : link.child_profiles) as { id: string; first_name: string; linked_user_id: string | null; photo_consent: boolean | null } | null;
    if (!child?.linked_user_id) continue;
    const childData = await poseRows(admin, child.linked_user_id);
    await writePdf(outDir, `parent-${fileSafe(child.first_name)}.pdf`, parentReport({
      childFirstName: child.first_name,
      clips: childData.clips,
      latestFix: childData.clips[0]?.oneFix ?? null,
    }));
    const childPhoto = await photoFor(admin, child.linked_user_id);
    const allowChildStills = stillsAllowed({ junior: true, photoConsent: child.photo_consent ?? childPhoto.photoConsent, viewer: 'parent' });
    await writePdf(outDir, `parent-session-${fileSafe(child.first_name)}.pdf`, await sessionDoc(admin, child.first_name, childData.clips, allowChildStills));
  }

  console.log(`Wrote reports to ${outDir}`);
}

if (process.argv[1]?.includes('render-for-user')) void main();
