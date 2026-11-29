import type { SupabaseClient } from '@supabase/supabase-js';
import type { PredictInput, PredictContext } from './predict';
import { predictLbw } from './predict';
import { addToProfile, PROFILE_MIN_FRAMES, PROFILE_MIN_TO_PAD, type ProfileObservation, type ProfileState } from './profile';
import type { PriorEntry, PriorTable } from './priors';
import type { BowlerClass, LbwResult, PitchMeta } from './types';

// The persistence for pitch profiles and priors. Nothing here runs unless a caller passes a Supabase client, and the tables come from
// supabase/migrations/20261129000001_lbw_pitch_profiles.sql, which is a proposal and has not been applied anywhere.

type ObservationRow = {
  bowler_class: BowlerClass;
  rebound: number; pace_retention: number; lateral_kick: number;
  rebound_var: number; pace_retention_var: number; lateral_kick_var: number;
  post_frames: number; bounce_to_pad: number;
};

export type PriorRow = {
  level: 'class' | 'surface' | 'type';
  bowler_class: BowlerClass;
  surface: string | null; grass_cover: string | null; moisture: string | null; wear: string | null;
  n: number;
  rebound_mean: number; rebound_var: number;
  pace_retention_mean: number; pace_retention_var: number;
  lateral_kick_mean: number; lateral_kick_var: number;
};

export const observationToRow = (o: ProfileObservation): ObservationRow => ({
  bowler_class: o.bowlerClass,
  rebound: o.e.m, pace_retention: o.rz.m, lateral_kick: o.k.m,
  rebound_var: o.e.v, pace_retention_var: o.rz.v, lateral_kick_var: o.k.v,
  post_frames: o.postFrames, bounce_to_pad: o.toPad,
});

export const rowToObservation = (r: ObservationRow): ProfileObservation => ({
  bowlerClass: r.bowler_class,
  e: { m: Number(r.rebound), v: Number(r.rebound_var) },
  rz: { m: Number(r.pace_retention), v: Number(r.pace_retention_var) },
  k: { m: Number(r.lateral_kick), v: Number(r.lateral_kick_var) },
  postFrames: r.post_frames,
  toPad: Number(r.bounce_to_pad),
});

export const priorRowToEntry = (r: PriorRow): PriorEntry => ({
  level: r.level,
  bowlerClass: r.bowler_class,
  ...(r.surface ? { surface: r.surface } : {}),
  ...(r.grass_cover ? { grassCover: r.grass_cover } : {}),
  ...(r.moisture ? { moisture: r.moisture } : {}),
  ...(r.wear ? { wear: r.wear } : {}),
  n: r.n,
  prior: {
    e: { m: Number(r.rebound_mean), v: Number(r.rebound_var) },
    rz: { m: Number(r.pace_retention_mean), v: Number(r.pace_retention_var) },
    k: { m: Number(r.lateral_kick_mean), v: Number(r.lateral_kick_var) },
  },
});

export const priorEntryToRow = (e: PriorEntry): PriorRow => ({
  level: e.level,
  bowler_class: e.bowlerClass,
  surface: e.surface ?? null, grass_cover: e.grassCover ?? null, moisture: e.moisture ?? null, wear: e.wear ?? null,
  n: e.n,
  rebound_mean: e.prior.e.m, rebound_var: e.prior.e.v,
  pace_retention_mean: e.prior.rz.m, pace_retention_var: e.prior.rz.v,
  lateral_kick_mean: e.prior.k.m, lateral_kick_var: e.prior.k.v,
});

export async function createPitchProfile(
  supabase: SupabaseClient, userId: string, meta: PitchMeta, opts: { clubId?: string | null; sessionLabel?: string | null } = {},
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const { data, error } = await supabase.from('pitch_profiles').insert({
    user_id: userId, club_id: opts.clubId ?? null, session_label: opts.sessionLabel ?? null,
    surface: meta.surface, grass_cover: meta.grassCover ?? null, moisture: meta.moisture ?? null, wear: meta.wear ?? null, ground_id: meta.groundId ?? null,
  }).select('id').single();
  if (error || !data) return { ok: false, error: 'Could not start the pitch profile.' };
  return { ok: true, id: (data as { id: string }).id };
}

/** Reads a pitch profile's metadata and the deliveries recorded on it, as the signed-in user: row level security decides whose rows come back. */
export async function loadPitchProfile(supabase: SupabaseClient, profileId: string): Promise<{ meta: PitchMeta; state: ProfileState } | null> {
  const { data: row, error } = await supabase.from('pitch_profiles')
    .select('surface, grass_cover, moisture, wear, ground_id').eq('id', profileId).maybeSingle();
  if (error) throw new Error('Could not load the pitch profile.');
  if (!row) return null;
  const p = row as { surface: PitchMeta['surface']; grass_cover: PitchMeta['grassCover'] | null; moisture: PitchMeta['moisture'] | null; wear: PitchMeta['wear'] | null; ground_id: string | null };
  const { data: rows, error: obsError } = await supabase.from('pitch_delivery_observations')
    .select('bowler_class, rebound, pace_retention, lateral_kick, rebound_var, pace_retention_var, lateral_kick_var, post_frames, bounce_to_pad')
    .eq('profile_id', profileId).order('created_at', { ascending: true });
  if (obsError) throw new Error('Could not load the pitch profile.');
  return {
    meta: { surface: p.surface, grassCover: p.grass_cover ?? undefined, moisture: p.moisture ?? undefined, wear: p.wear ?? undefined, groundId: p.ground_id },
    state: { observations: ((rows ?? []) as ObservationRow[]).map(rowToObservation) },
  };
}

/** The priors held in the table, or null when there are none (the shipped, synthetic ones then apply). */
export async function loadPriorTable(supabase: SupabaseClient): Promise<PriorTable | null> {
  const { data, error } = await supabase.from('pitch_type_priors').select('*');
  if (error) throw new Error('Could not load the pitch priors.');
  const rows = (data ?? []) as PriorRow[];
  return rows.length ? rows.map(priorRowToEntry) : null;
}

/**
 * Predicts for one delivery in a session and, when the delivery was measured well enough to teach the profile anything, records it.
 * A refused delivery records nothing. The prediction is advisory only.
 */
export async function predictInSession(
  supabase: SupabaseClient, userId: string, profileId: string, input: PredictInput, ctx: Pick<PredictContext, 'calibration'> = {},
): Promise<{ ok: true; result: LbwResult; recorded: boolean } | { ok: false; error: string; status: number }> {
  let loaded: Awaited<ReturnType<typeof loadPitchProfile>>;
  let priors: PriorTable | null;
  try {
    loaded = await loadPitchProfile(supabase, profileId);
    priors = await loadPriorTable(supabase);
  } catch {
    return { ok: false, error: 'Could not load the pitch profile.', status: 500 };
  }
  if (!loaded) return { ok: false, error: 'That pitch profile was not found.', status: 404 };
  const result = predictLbw(input, { ...ctx, pitch: loaded.meta, profile: loaded.state, ...(priors ? { priors } : {}) });
  let recorded = false;
  if (result.ok) {
    const next: ProfileState = addToProfile(loaded.state, result.observation);
    if (next.observations.length > loaded.state.observations.length) {
      const { error } = await supabase.from('pitch_delivery_observations').insert({ profile_id: profileId, user_id: userId, ...observationToRow(result.observation) });
      recorded = !error;
    }
  }
  return { ok: true, result, recorded };
}

export const PROFILE_LEARNS_FROM = { minFrames: PROFILE_MIN_FRAMES, minToPad: PROFILE_MIN_TO_PAD };
