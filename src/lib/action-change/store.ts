import type { SupabaseClient } from '@supabase/supabase-js';
import { buildBaseline, type Baseline, type BaselineClip } from './baseline';
import { BASELINE_MAX_CLIPS, BASELINE_MIN_CLIPS, type ClipSummary, type Hand } from './types';

type Row = { id: string; hand: Hand; shared_with_coach: boolean; updated_at: string };
type ClipRow = { id: string; pose_frames_id: string | null; clip: ClipSummary; created_at: string };

export type BaselineState = {
  id: string;
  hand: Hand;
  sharedWithCoach: boolean;
  clipCount: number;
  ready: boolean;
  clips: { id: string; createdAt: string; coverage: number; keyTimes: ClipSummary['keyTimes'] }[];
  baseline: Baseline | null;
};

/** Reads a baseline and its clips as the signed-in user. Row level security decides whose rows come back. */
export async function loadBaseline(supabase: SupabaseClient, ownerId: string, hand: Hand): Promise<{ state: BaselineState; clips: BaselineClip[] } | null> {
  const { data: row, error } = await supabase.from('action_baselines')
    .select('id, hand, shared_with_coach, updated_at')
    .eq('user_id', ownerId).eq('mode', 'bowling').eq('hand', hand).maybeSingle();
  if (error) throw new Error('Could not load the baseline.');
  if (!row) return null;
  const b = row as Row;
  const { data: rows, error: clipError } = await supabase.from('action_baseline_clips')
    .select('id, pose_frames_id, clip, created_at').eq('baseline_id', b.id).order('created_at', { ascending: true });
  if (clipError) throw new Error('Could not load the baseline.');
  const clips: BaselineClip[] = ((rows ?? []) as ClipRow[]).map((r) => ({ id: r.id, summary: r.clip, poseFramesId: r.pose_frames_id }));
  const built = buildBaseline(clips);
  return {
    clips,
    state: {
      id: b.id,
      hand: b.hand,
      sharedWithCoach: b.shared_with_coach,
      clipCount: clips.length,
      ready: built.ok,
      clips: ((rows ?? []) as ClipRow[]).map((r) => ({ id: r.id, createdAt: r.created_at, coverage: r.clip.coverage, keyTimes: r.clip.keyTimes })),
      baseline: built.ok ? built.baseline : null,
    },
  };
}

/** Adds a clip to the player's baseline for that arm, making the baseline if there is none. */
export async function addBaselineClip(
  supabase: SupabaseClient, userId: string, summary: ClipSummary, poseFramesId: string | null,
): Promise<{ ok: true; state: BaselineState } | { ok: false; error: string; status: number }> {
  let loaded = await loadBaseline(supabase, userId, summary.hand);
  if (!loaded) {
    const { error } = await supabase.from('action_baselines').insert({ user_id: userId, mode: 'bowling', hand: summary.hand });
    if (error) return { ok: false, error: 'Could not start the baseline.', status: 500 };
    loaded = await loadBaseline(supabase, userId, summary.hand);
    if (!loaded) return { ok: false, error: 'Could not start the baseline.', status: 500 };
  }
  const tooMany = `A baseline uses at most ${BASELINE_MAX_CLIPS} clips. Remove one first.`;
  const already = 'That clip is already in your baseline.';
  // Postgres stores the id in lowercase. The same clip sent in another case is still the same clip.
  if (poseFramesId && loaded.clips.some((c) => c.poseFramesId?.toLowerCase() === poseFramesId.toLowerCase())) {
    return { ok: false, error: already, status: 409 };
  }
  if (loaded.clips.length >= BASELINE_MAX_CLIPS) return { ok: false, error: tooMany, status: 409 };
  const { error } = await supabase.from('action_baseline_clips').insert({
    baseline_id: loaded.state.id, user_id: userId, pose_frames_id: poseFramesId, clip: summary,
  });
  // 23514 is the trigger's check_violation when a concurrent insert got the fifth clip in first.
  // 23505 is the partial unique index when a concurrent insert saved this same clip first.
  if (error?.code === '23514') return { ok: false, error: tooMany, status: 409 };
  if (error?.code === '23505') return { ok: false, error: already, status: 409 };
  if (error) return { ok: false, error: 'Could not save that clip.', status: 500 };
  return refresh(supabase, userId, summary.hand);
}

export async function removeBaselineClip(supabase: SupabaseClient, userId: string, hand: Hand, clipId: string) {
  const { error } = await supabase.from('action_baseline_clips').delete().eq('id', clipId).eq('user_id', userId);
  if (error) return { ok: false as const, error: 'Could not remove that clip.', status: 500 };
  return refresh(supabase, userId, hand);
}

export async function setSharing(supabase: SupabaseClient, userId: string, hand: Hand, shared: boolean) {
  const { error } = await supabase.from('action_baselines').update({ shared_with_coach: shared, updated_at: new Date().toISOString() })
    .eq('user_id', userId).eq('mode', 'bowling').eq('hand', hand);
  if (error) return { ok: false as const, error: 'Could not change sharing.', status: 500 };
  return refresh(supabase, userId, hand);
}

/** Reloads the baseline and keeps its stored summary in step with its clips. */
async function refresh(supabase: SupabaseClient, userId: string, hand: Hand): Promise<{ ok: true; state: BaselineState } | { ok: false; error: string; status: number }> {
  const loaded = await loadBaseline(supabase, userId, hand);
  if (!loaded) return { ok: false, error: 'There is no baseline yet.', status: 404 };
  await supabase.from('action_baselines')
    .update({ summary: loaded.state.baseline, updated_at: new Date().toISOString() }).eq('id', loaded.state.id);
  return { ok: true, state: loaded.state };
}

export const BASELINE_RULE = `Mark ${BASELINE_MIN_CLIPS} to ${BASELINE_MAX_CLIPS} clips as your baseline.`;
