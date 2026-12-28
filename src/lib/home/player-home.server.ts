// Server reads for the player's Home. Each one says whether it worked, so a failed read is never shown as zero.
// All reads are scoped to the signed-in player's own rows. Nothing here widens access.

import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { missingSchema } from '@/lib/analysis/session-server';
import { daysAgoIso } from '@/lib/utils/dates';
import { ANALYSIS_WINDOW, empty, failed, ok, type BookingRow, type Loaded } from '@/lib/home/player-home';
import type { SavedAnalysis } from '@/lib/analysis/compare';

export type AnalysisRow = { id: string; created_at: string; session_id: string | null; coaching_paragraph: string | null; result_json: Partial<SavedAnalysis> | null };
export type AnalysisSummary = { total: number; rows: AnalysisRow[] };

const hasShape = (r: AnalysisRow) => !!r.result_json && typeof r.result_json.mode === 'string' && typeof r.result_json.overall === 'number' && Array.isArray(r.result_json.metrics);

/** The player's saved technique analyses: the true total, and the newest ANALYSIS_WINDOW of them with a usable shape. */
export const loadAnalyses = cache(async (userId: string): Promise<Loaded<AnalysisSummary>> => {
  try {
    const db = createAdminClient();
    const base = () => db.from('analysis_results').select('id, created_at, coaching_paragraph, result_json', { count: 'exact' }).eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(ANALYSIS_WINDOW);
    let res = await db.from('analysis_results').select('id, created_at, session_id, coaching_paragraph, result_json', { count: 'exact' }).eq('user_id', userId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(ANALYSIS_WINDOW);
    let rows: AnalysisRow[];
    if (res.error && missingSchema(res.error)) {
      // An older database without sessions: the same rows, each opened as a one-ball report
      const older = await base();
      if (older.error) return failed();
      res = older as unknown as typeof res;
      rows = ((older.data ?? []) as Array<Omit<AnalysisRow, 'session_id'>>).map((r) => ({ ...r, session_id: null }));
    } else if (res.error) {
      return failed();
    } else {
      rows = (res.data ?? []) as AnalysisRow[];
    }
    const total = res.count ?? rows.length;
    if (total === 0) return empty();
    return ok({ total, rows: rows.filter(hasShape) });
  } catch {
    return failed();
  }
});

/** Nets sessions in the last 7 days: technique sessions plus single clips that had no session. Null-safe: errors are reported. */
export async function loadNetsThisWeek(userId: string): Promise<Loaded<number>> {
  try {
    const db: SupabaseClient = createAdminClient();
    const since = daysAgoIso(7);
    const loose = await db.from('analysis_results').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('analysis_type', 'pose').is('session_id', null).gte('created_at', since);
    if (loose.error && !missingSchema(loose.error)) return failed();
    if (loose.error) {
      // No session column yet: every clip counts as its own session
      const all = await db.from('analysis_results').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('analysis_type', 'pose').gte('created_at', since);
      return all.error ? failed() : ok(all.count ?? 0);
    }
    const sessions = await db.from('technique_sessions').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('started_at', since);
    if (sessions.error) return missingSchema(sessions.error) ? ok(loose.count ?? 0) : failed();
    return ok((sessions.count ?? 0) + (loose.count ?? 0));
  } catch {
    return failed();
  }
}

/** Scores earned in the last 7 days, summed from the ledger itself (not from a short list of recent entries). */
export async function loadScoresThisWeek(userId: string): Promise<Loaded<number>> {
  try {
    const { data, error } = await createAdminClient().from('scores_ledger').select('amount').eq('user_id', userId).gte('created_at', daysAgoIso(7)).limit(1000);
    if (error) return failed();
    return ok((data ?? []).reduce((n, r) => n + Math.max(0, Number((r as { amount: number }).amount) || 0), 0));
  } catch {
    return failed();
  }
}

/** The player's own coaching bookings, read as the signed-in player so row security applies. */
export async function loadBookings(db: SupabaseClient, userId: string): Promise<Loaded<BookingRow[]>> {
  try {
    const { data, error } = await db.from('coaching_bookings').select('id, session_date, session_time, status, listing:coaching_listings(title)').eq('player_user_id', userId).in('status', ['pending', 'confirmed']).order('session_date', { ascending: true }).limit(50);
    if (error) return failed();
    const rows = (data ?? []) as unknown as BookingRow[];
    return rows.length === 0 ? empty() : ok(rows);
  } catch {
    return failed();
  }
}
