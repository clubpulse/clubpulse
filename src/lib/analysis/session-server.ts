// Server side of technique sessions. Every call acts as the signed-in person (RLS), and every call fails open:
// until the sessions migration is applied the tables and the session_id column do not exist, and the app carries on
// exactly as before (balls save with no session, My Progress lists them as one-ball sessions).

import type { SupabaseClient } from '@supabase/supabase-js';
import { asAnalysisRows, summariseProgress, type AnalysisRow, type ProgressReport, type SessionInfo } from '@/lib/analysis/reports';
import { ballLines, ballOf, deltaVsPrevious, fallbackReport, parseSessionParam, sessionStats, type Ball, type SessionReport } from '@/lib/analysis/session';
import { ballDetailOf, type BallDetail } from '@/lib/analysis/session-detail';
import { NET_LAB_BUCKET } from '@/lib/net-lab/model';
import { savedRead } from '@/lib/coach/simple-read';

export type SessionRow = {
  id: string;
  title: string | null;
  mode: string | null;
  hand: string | null;
  started_at: string;
  ended_at: string | null;
  ball_count: number;
  avg_mark: number | null;
  best_mark: number | null;
  report_json: SessionReport | null;
};

export const SESSION_COLUMNS = 'id, title, mode, hand, started_at, ended_at, ball_count, avg_mark, best_mark, report_json';
export const ROW_COLUMNS = 'id, created_at, analysis_type, result_json, coaching_paragraph';

/** True when a database error means the sessions migration has not been applied. */
export function missingSchema(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  return ['42P01', '42703', 'PGRST200', 'PGRST204', 'PGRST205'].includes(code) || /technique_sessions|session_id/i.test(error.message ?? '');
}

export type LoadedSession = {
  session: SessionRow;
  rows: AnalysisRow[];
  balls: Ball[];
  /** True for an older single ball that never had a session */
  single: boolean;
};

/** One session with all its balls. "r-<uuid>" gives an older single ball as a one-ball session. Null when not found. */
export async function loadSession(supabase: SupabaseClient, userId: string, param: string): Promise<LoadedSession | null> {
  const parsed = parseSessionParam(param);
  if (!parsed) return null;

  if (parsed.kind === 'ball') {
    const { data } = await supabase.from('analysis_results').select(ROW_COLUMNS).eq('user_id', userId).eq('id', parsed.id).maybeSingle();
    const rows = asAnalysisRows(data ? [data] : []);
    if (!rows.length) return null;
    const balls = rows.map(ballOf);
    const stats = sessionStats(balls);
    return {
      session: { id: param, title: null, mode: rows[0].result_json?.mode ?? null, hand: null, started_at: rows[0].created_at, ended_at: rows[0].created_at, ball_count: 1, avg_mark: stats.avgMark, best_mark: stats.bestMark, report_json: null },
      rows, balls, single: true,
    };
  }

  const { data: session, error } = await supabase.from('technique_sessions').select(SESSION_COLUMNS).eq('user_id', userId).eq('id', parsed.id).maybeSingle();
  if (error || !session) return null;
  const { data } = await supabase.from('analysis_results').select(ROW_COLUMNS).eq('user_id', userId).eq('session_id', parsed.id).order('created_at', { ascending: true }).limit(200);
  const rows = asAnalysisRows(data);
  return { session: session as SessionRow, rows, balls: rows.map(ballOf), single: false };
}

/** Average mark of the user's most recent finished session before `before`, for the delta. */
export async function previousAverage(supabase: SupabaseClient, userId: string, before: string, excludeId: string, mode: string | null): Promise<number | null> {
  let q = supabase.from('technique_sessions').select('avg_mark').eq('user_id', userId).neq('id', excludeId).not('ended_at', 'is', null).not('avg_mark', 'is', null).lt('started_at', before).order('started_at', { ascending: false }).limit(1);
  if (mode) q = q.eq('mode', mode);
  const { data } = await q;
  const v = (data as Array<{ avg_mark: number | null }> | null)?.[0]?.avg_mark;
  return typeof v === 'number' ? v : null;
}

export { deltaVsPrevious };

/** Full per-ball detail for the report, with any saved clip turned into a short signed link as the signed-in person (RLS). Fails open: no clip, no player. */
export async function ballDetails(supabase: SupabaseClient, loaded: LoadedSession): Promise<BallDetail[]> {
  const details = loaded.rows.map((row, i) => ballDetailOf(row, i + 1));
  await Promise.all(details.map(async (d) => {
    if (d.clipUrl || !d.clipPath) return;
    try {
      const { data } = await supabase.storage.from(NET_LAB_BUCKET).createSignedUrl(d.clipPath, 60 * 30);
      d.clipUrl = data?.signedUrl ?? null;
    } catch { d.clipUrl = null; }
  }));
  return details.map((d) => ({ ...d, clipPath: null }));
}

/** My Progress for one person: balls grouped into sessions, falling back to one-ball sessions until the migration exists. */
export async function loadProgress(supabase: SupabaseClient, userId: string): Promise<ProgressReport | null> {
  let data: unknown;
  let error: { code?: string; message?: string } | null;
  ({ data, error } = await supabase.from('analysis_results').select(`${ROW_COLUMNS}, session_id`).eq('user_id', userId).order('created_at', { ascending: false }).limit(300));
  if (error && missingSchema(error)) {
    ({ data, error } = await supabase.from('analysis_results').select(ROW_COLUMNS).eq('user_id', userId).order('created_at', { ascending: false }).limit(300));
  }
  if (error) return null;
  const rows = asAnalysisRows(data);

  const info = new Map<string, SessionInfo>();
  const ids = [...new Set(rows.map((r) => r.session_id).filter((v): v is string => !!v))];
  if (ids.length) {
    const { data: sessions } = await supabase.from('technique_sessions').select('id, started_at, ended_at, report_json').eq('user_id', userId).in('id', ids);
    for (const s of (sessions ?? []) as Array<SessionInfo & { id: string }>) info.set(s.id, s);
  }
  return summariseProgress(rows, info);
}

/** The report shown for a session: the saved one, or one built from its balls when it was never ended. */
export async function reportFor(supabase: SupabaseClient, userId: string, loaded: LoadedSession): Promise<SessionReport> {
  const stats = sessionStats(loaded.balls);
  if (loaded.single) {
    const row = loaded.rows[0];
    const ball = loaded.balls[0];
    const read = savedRead(row);
    return {
      headline: ball.mark != null ? `One ball, marked ${ball.mark}.` : 'One ball tracked.',
      wentWell: read?.wentWell ?? 'You got a clear clip. That is the start of a picture.',
      mainFix: ball.fix ?? 'Film another to find your main fix.',
      nextSessionDrill: read?.nextDrill ?? 'Ten slow shadow reps before you start, then film again.',
      ballBreakdown: ballLines(loaded.balls),
      weakestMark: stats.weakestMark, mostCommonFix: stats.mostCommonFix, deltaVsPrevious: null,
    };
  }
  if (loaded.session.report_json) return loaded.session.report_json;
  const prev = await previousAverage(supabase, userId, loaded.session.started_at, loaded.session.id, loaded.session.mode);
  return fallbackReport(stats, loaded.balls, deltaVsPrevious(stats.avgMark, prev));
}
