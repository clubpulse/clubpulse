// Server-side reads for the player's Today view: how many nets sessions this week, and the latest session video for the
// "Last session" thumbnail. Both fail open: a missing table or column gives a smaller answer, never an error.

import type { SupabaseClient } from '@supabase/supabase-js';
import { missingSchema } from '@/lib/analysis/session-server';
import { replaySourceOf } from '@/lib/analysis/session-detail';
import { HIGHLIGHTS_BUCKET } from '@/lib/highlights';
import { NET_LAB_BUCKET } from '@/lib/net-lab/model';

type Err = { code?: string; message?: string } | null;

/**
 * Nets sessions in the last 7 days: technique sessions, plus older pose analyses with no session (each one ball, one session).
 * If the sessions table or the session_id column is missing, it counts the pose analyses instead.
 */
export async function netsSessionsThisWeek(db: SupabaseClient, userId: string, sinceIso: string): Promise<number> {
  const poses = () => db.from('analysis_results').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('analysis_type', 'pose').gte('created_at', sinceIso);
  try {
    const sessions = await db.from('technique_sessions').select('id', { count: 'exact', head: true }).eq('user_id', userId).gte('started_at', sinceIso);
    if (sessions.error) throw sessions.error;
    const loose = await poses().is('session_id', null);
    if (loose.error) throw loose.error;
    return (sessions.count ?? 0) + (loose.count ?? 0);
  } catch (e) {
    if (e && typeof e === 'object' && !missingSchema(e as Err)) return 0;
    try {
      const all = await poses();
      return all.error ? 0 : all.count ?? 0;
    } catch { return 0; }
  }
}

type Candidate = { at: string; bucket: string; path: string | null; url: string | null };

const text = (v: unknown) => (typeof v === 'string' && v ? v : null);

/** The player's newest stored session video as a short-lived signed link, or null. Read as the signed-in player so row and storage policies apply. */
export async function lastSessionVideo(db: SupabaseClient, rows: Array<{ created_at: string; result_json: unknown }>): Promise<string | null> {
  const found: Candidate[] = [];

  // 1. A clip saved on a pose analysis row (the newest rows are already loaded)
  for (const r of rows) {
    const { clipUrl, clipPath } = replaySourceOf(r.result_json);
    if (clipUrl || clipPath) found.push({ at: r.created_at, bucket: NET_LAB_BUCKET, path: clipPath, url: clipUrl });
  }
  // 2. Net Lab clips
  try {
    const { data } = await db.from('net_lab_balls').select('storage_path, created_at').not('storage_path', 'is', null).order('created_at', { ascending: false }).limit(1);
    for (const b of (data ?? []) as Array<{ storage_path: string | null; created_at: string }>) if (b.storage_path) found.push({ at: b.created_at, bucket: NET_LAB_BUCKET, path: b.storage_path, url: null });
  } catch { /* table not there: skip */ }
  // 3. Highlight reels
  try {
    const { data } = await db.from('highlights').select('clips, created_at').order('created_at', { ascending: false }).limit(1);
    for (const h of (data ?? []) as Array<{ clips: unknown; created_at: string }>) {
      const first = Array.isArray(h.clips) ? (h.clips[0] as { path?: unknown } | undefined) : undefined;
      const path = text(first?.path);
      if (path && !path.startsWith('http') && !path.startsWith('demo/') && !path.includes('..')) found.push({ at: h.created_at, bucket: HIGHLIGHTS_BUCKET, path, url: null });
    }
  } catch { /* table not there: skip */ }

  found.sort((a, b) => (a.at < b.at ? 1 : -1));
  for (const c of found) {
    if (c.url && /^https:\/\//.test(c.url)) return c.url;
    if (!c.path) continue;
    try {
      const { data } = await db.storage.from(c.bucket).createSignedUrl(c.path, 60 * 30);
      if (data?.signedUrl) return data.signedUrl;
    } catch { /* try the next one */ }
  }
  return null;
}
