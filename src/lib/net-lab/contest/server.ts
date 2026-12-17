import 'server-only';
// Server side of the contest: create a session with its field, record a ball (the server makes the call itself, from the
// inputs, against the stored field, so a client cannot post an outcome the engine would not give), and finish a session.
// The routes pass the service-role client. Contest tables are not writable by a signed-in user. This module still checks
// who the caller is, that the opponent is a real profile in the same age group, and that a finished session is claimed
// once. Profile totals use the same admin client.

import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { createAdminClient } from '@/lib/supabase/admin';
import { netLabGate } from '@/lib/net-lab/service';
import { BOUNDARY_RADIUS } from './constants';
import { loadContestPlayer, mayPlayContest } from './opponents';
import { parseBallStory } from './ballstory';
import { decide } from './engine';
import { FIELD_PRESETS } from './presets';
import { points, sessionStats, SESSION_BALLS, winner, type ScoredBall } from './session';
import { OUTCOMES, type Field, type Outcome } from './types';

export const fielderSchema = z.object({
  id: z.string().min(1).max(40), role: z.enum(['fielder', 'keeper', 'bowler']),
  x: z.number().finite().min(-120).max(120), y: z.number().finite().min(-120).max(120), label: z.string().max(40).optional(),
});
export const fieldSchema = z.object({
  preset: z.enum(FIELD_PRESETS).nullable().default(null),
  fielders: z.array(fielderSchema).length(11).refine(
    (f) => f.filter((x) => x.role === 'keeper').length === 1 && f.filter((x) => x.role === 'bowler').length === 1,
    'One keeper, one bowler and nine fielders.'),
  boundaryM: z.number().finite().min(30).max(100).default(BOUNDARY_RADIUS),
});

export const createSchema = z.object({
  opponentId: z.string().uuid(),
  role: z.enum(['bowler', 'batter']),
  totalBalls: z.number().refine((n) => (SESSION_BALLS as readonly number[]).includes(n), 'Choose 6, 12 or 18 balls.').default(6),
  field: fieldSchema,
}).strict();

export const ballSchema = z.object({
  ballIndex: z.number().int().min(0).max(59),
  story: z.unknown(),
  source: z.enum(['tracker', 'manual']).default('tracker'),
  accepted: z.boolean().default(true),
  replays: z.number().int().min(0).max(9).default(0),
}).strict();

type Reply<T> = { ok: true; data: T } | { ok: false; error: string; status: number };
const fail = (error: string, status = 400): { ok: false; error: string; status: number } => ({ ok: false, error, status });

export async function createContestSession(db: SupabaseClient, userId: string, body: z.infer<typeof createSchema>): Promise<Reply<{ id: string; batterHand: 'RHB' | 'LHB' }>> {
  if (body.opponentId === userId) return fail('Choose someone else to play against.');
  const [caller, opponent] = await Promise.all([loadContestPlayer(db, userId), loadContestPlayer(db, body.opponentId)]);
  const allowed = mayPlayContest(caller, opponent);
  if (!allowed.ok) return fail(allowed.error, allowed.status);
  const locked = await netLabGate(userId);
  if (locked) return fail(locked.error, locked.status);
  const bowlerId = body.role === 'bowler' ? userId : body.opponentId;
  const batterId = body.role === 'batter' ? userId : body.opponentId;
  const { data: session, error } = await db.from('netlab_sessions').insert({
    bowler_id: bowlerId, batter_id: batterId, created_by: userId, total_balls: body.totalBalls, status: 'live', started_at: new Date().toISOString(),
    format: { boundaryM: body.field.boundaryM },
  }).select('id, format').single();
  if (error || !session) {
    const message = error?.message ?? '';
    if (message.includes('netlab_consent')) return fail('This player needs the guardian check first.', 403);
    if (message.includes('netlab_opponent')) return fail('You can only play someone in your own age group.', 403);
    return fail('Could not start the session.');
  }
  const { error: fieldError } = await db.from('netlab_fields').insert({
    session_id: session.id, created_by: userId, preset: body.field.preset, fielders: body.field.fielders, boundary_m: body.field.boundaryM,
  });
  if (fieldError) { await db.from('netlab_sessions').delete().eq('id', session.id); return fail('Could not save the field.'); }
  // The database copied the batter's hand into the session's format when it was created
  const batterHand = (session.format as { batterHand?: string } | null)?.batterHand === 'LHB' ? 'LHB' : 'RHB';
  return { ok: true, data: { id: session.id as string, batterHand } };
}

async function loadField(db: SupabaseClient, sessionId: string): Promise<{ field: Field; boundary: number } | null> {
  const { data } = await db.from('netlab_fields').select('fielders, boundary_m').eq('session_id', sessionId).maybeSingle();
  if (!data) return null;
  const fielders = z.array(fielderSchema).safeParse(data.fielders);
  return fielders.success ? { field: { name: 'Session field', fielders: fielders.data }, boundary: Number(data.boundary_m) } : null;
}

export async function recordBall(db: SupabaseClient, userId: string, sessionId: string, body: z.infer<typeof ballSchema>): Promise<Reply<{ outcome: Outcome; reason: string; confidence: number; totalRuns: number }>> {
  const { data: session } = await db.from('netlab_sessions').select('id, created_by, status').eq('id', sessionId).maybeSingle();
  if (!session) return fail('Session not found.', 404);
  if (session.created_by !== userId) return fail('Only the phone running the session can add balls.', 403);
  if (session.status === 'done') return fail('This session is finished.', 409);
  const loaded = await loadField(db, sessionId);
  if (!loaded) return fail('The field has not been set.', 409);
  const story = parseBallStory(body.story);
  if (!story) return fail('That is not a ball story.', 422);
  const call = decide(story.input, loaded.field, { boundaryRadius: loaded.boundary });
  if (call.outcome == null) return fail(`Not read yet: ${call.missing.join(', ')}.`, 422);
  const needsOk = call.needsConfirmation && !body.accepted;
  if (needsOk) return fail('Low confidence: accept the call or bowl it again.', 409);
  const row = {
    session_id: sessionId, created_by: userId, ball_index: body.ballIndex, outcome: call.outcome,
    extras_no_ball: call.extras.noBall, extras_wide: call.extras.wide, runs_off_bat: call.runsOffBat, total_runs: Math.min(8, call.totalRuns),
    wicket: call.wicket, reason: call.reason.slice(0, 240), confidence: call.confidence, accepted: body.accepted, replays: body.replays,
    inputs: story.input, evidence: { landingFrame: call.evidence.landingFrame, bounce: call.evidence.bounce }, source: body.source,
  };
  const { error } = await db.from('netlab_balls').upsert(row, { onConflict: 'session_id,ball_index' });
  if (error) return fail('Could not save the ball.');
  return { ok: true, data: { outcome: call.outcome, reason: call.reason, confidence: call.confidence, totalRuns: call.totalRuns } };
}

type BallRow = { ball_index: number; outcome: string; extras_no_ball: boolean; extras_wide: boolean; runs_off_bat: number; total_runs: number; wicket: 'bowled' | 'caught' | 'lbw' | null };
export const rowsToScored = (rows: BallRow[]): ScoredBall[] => rows.flatMap((r) => (OUTCOMES as readonly string[]).includes(r.outcome)
  ? [{ index: r.ball_index, call: { outcome: r.outcome as Outcome, extras: { noBall: r.extras_no_ball, wide: r.extras_wide }, runsOffBat: r.runs_off_bat, totalRuns: r.total_runs, wicket: r.wicket } }] : []);

export async function finishContestSession(db: SupabaseClient, userId: string, sessionId: string) {
  const { data: session } = await db.from('netlab_sessions').select('id, created_by, bowler_id, batter_id, total_balls, status, result').eq('id', sessionId).maybeSingle();
  if (!session) return fail('Session not found.', 404);
  if (session.created_by !== userId) return fail('Only the phone running the session can finish it.', 403);
  if (session.status === 'done') return { ok: true as const, data: session.result as Record<string, unknown> };
  const { data: rows } = await db.from('netlab_balls').select('ball_index, outcome, extras_no_ball, extras_wide, runs_off_bat, total_runs, wicket').eq('session_id', sessionId).order('ball_index');
  const scored = rowsToScored((rows ?? []) as BallRow[]);
  const stats = sessionStats(scored, session.total_balls);
  if (!stats.done) return fail(`${stats.ballsLeft} ball${stats.ballsLeft === 1 ? '' : 's'} still to bowl.`, 409);
  const verdict = winner(stats, session.total_balls);
  const pts = points(stats, verdict);
  const result = { ...stats, winner: verdict.winner, net: verdict.net, par: verdict.par, points: pts };
  // Claim the finish first. points_awarded can only flip false to true, and a done session cannot go live again,
  // so a second call finds no row and does not add the points.
  const { data: claimed, error: claimError } = await db.from('netlab_sessions').update({
    status: 'done', result, ended_at: new Date().toISOString(), points_awarded: true,
  }).eq('id', sessionId).neq('status', 'done').select('id');
  if (claimError) return fail('Could not finish the session.');
  if (!claimed?.length) return { ok: true as const, data: result };
  const admin = createAdminClient();
  for (const [uid, add, bowled] of [[session.bowler_id, pts.bowler, true], [session.batter_id, pts.batter, false]] as const) {
    const { data: cur } = await admin.from('netlab_profiles').select('bowling_points, batting_points, sessions_bowled, sessions_batted').eq('user_id', uid).maybeSingle();
    await admin.from('netlab_profiles').upsert({
      user_id: uid,
      bowling_points: (cur?.bowling_points ?? 0) + (bowled ? add : 0), batting_points: (cur?.batting_points ?? 0) + (bowled ? 0 : add),
      sessions_bowled: (cur?.sessions_bowled ?? 0) + (bowled ? 1 : 0), sessions_batted: (cur?.sessions_batted ?? 0) + (bowled ? 0 : 1),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
  }
  return { ok: true as const, data: result };
}
