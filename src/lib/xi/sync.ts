// Sends match performances to The XI and pays the match Scores. Used by /api/xi/sync-match (one player) and by the
// scorecard close (every player on the card). Never throws; a failure here must not break scoring.
import { createAdminClient } from '@/lib/supabase/admin';
import { isLocked } from '@/lib/account/lock';
import { xiSyncPerformance, type XiPerformanceInput, type XiPerformanceResult } from '@/lib/xi/client';
import { awardXi } from '@/lib/xi/scores';

export type XiStats = Omit<XiPerformanceInput, 'xi_user_id' | 'match_id' | 'match_date' | 'opposition' | 'player_of_match'>;

export type SyncOutcome =
  | { synced: true; result: XiPerformanceResult; scores: number }
  | { synced: false; reason: 'not_linked' | 'account_locked' | 'xi_unavailable' | 'profile_unavailable' };

/** The Scores ledger reference for a match award. Idempotent per match and player. */
export const matchRef = (matchId: string, userId: string) => `xi_match:${matchId}:${userId}`;

export async function syncPlayerToXi(input: {
  userId: string;
  matchId: string;
  matchDate: string;
  opposition?: string | null;
  stats: XiStats;
  playerOfMatch?: boolean;
}): Promise<SyncOutcome> {
  const { userId, matchId } = input;
  const admin = createAdminClient();
  const { data: profile, error } = await admin.from('profiles').select('xi_user_id').eq('id', userId).maybeSingle();
  if (error || !profile) return { synced: false, reason: 'profile_unavailable' };
  const xiUserId = (profile as { xi_user_id: string | null }).xi_user_id;
  if (!xiUserId) return { synced: false, reason: 'not_linked' };
  // A locked under-18 account does not send anything to The XI and earns nothing
  if (await isLocked(userId)) return { synced: false, reason: 'account_locked' };

  const result = await xiSyncPerformance({
    xi_user_id: xiUserId,
    match_id: matchId,
    match_date: input.matchDate.slice(0, 10),
    ...(input.opposition ? { opposition: input.opposition } : {}),
    ...input.stats,
    player_of_match: input.playerOfMatch === true,
  });
  if (!result) return { synced: false, reason: 'xi_unavailable' };

  // Scores: +3 for the match (+5 more for player of the match). Once per match; a resend pays nothing.
  let scores = 0;
  const base = await awardXi(userId, 'xi_match_sync', matchRef(matchId, userId));
  if (base.ok) scores += base.amount ?? 0;
  if (input.playerOfMatch === true) {
    const pom = await awardXi(userId, 'xi_match_pom', `${matchRef(matchId, userId)}:pom`);
    if (pom.ok) scores += pom.amount ?? 0;
  }
  return { synced: true, result, scores };
}

type PlayerRow = {
  user_id: string; runs: number | null; balls_faced: number | null; fours: number | null; sixes: number | null;
  overs_bowled: number | string | null; runs_conceded: number | null; wickets: number | null;
  catches: number | null; run_outs: number | null; stumpings: number | null; how_out: string | null;
};

export type ScorecardRetry =
  | { ok: true; matchId: string; matchDate: string; opposition: string | null; stats: XiStats }
  | { ok: false; reason: 'not_found' | 'not_completed' | 'not_on_card' | 'no_performance' };

/**
 * The performance a signed-in player may retry to The XI. match_id is the scorecard id used by
 * syncScorecardToXi, so the ledger reference stays xi_match:<scorecardId>:<userId>. Stats come from
 * the completed card, never from the caller. Player of the match is not stored on the scorecard.
 */
export async function loadCompletedScorecardPerformance(scorecardId: string, userId: string): Promise<ScorecardRetry> {
  const admin = createAdminClient();
  const { data: card } = await admin.from('match_scorecards').select('id, match_date, opposition, status').eq('id', scorecardId).maybeSingle();
  if (!card) return { ok: false, reason: 'not_found' };
  const c = card as { id: string; match_date: string; opposition: string | null; status: string };
  if (c.status !== 'completed') return { ok: false, reason: 'not_completed' };
  const { data: row } = await admin.from('match_player_scores').select('*').eq('scorecard_id', scorecardId).eq('user_id', userId).maybeSingle();
  if (!row) return { ok: false, reason: 'not_on_card' };
  const stats = statsFromRow(row as PlayerRow);
  if (!stats) return { ok: false, reason: 'no_performance' };
  return { ok: true, matchId: c.id, matchDate: c.match_date, opposition: c.opposition, stats };
}

const n = (v: number | string | null | undefined) => Number(v ?? 0) || 0;

/** The flat stats for one scorecard row, or null when the player did nothing on the card. */
export function statsFromRow(r: PlayerRow): XiStats | null {
  const stats: XiStats = {
    runs_scored: n(r.runs), balls_faced: n(r.balls_faced), fours: n(r.fours), sixes: n(r.sixes),
    overs_bowled: n(r.overs_bowled), runs_conceded: n(r.runs_conceded), wickets: n(r.wickets),
    catches: n(r.catches), run_outs: n(r.run_outs), stumpings: n(r.stumpings),
  };
  const active = Object.values(stats).some((v) => (v ?? 0) > 0) || (!!r.how_out && !/did not bat/i.test(r.how_out));
  return active ? stats : null;
}

/**
 * Called when a scorecard is completed. Syncs every player who did something on the card, a few at a time.
 * Non-blocking by design: callers run it inside after(). Safe to run twice.
 */
export async function syncScorecardToXi(scorecardId: string): Promise<{ players: number; synced: number }> {
  try {
    const admin = createAdminClient();
    const { data: card } = await admin.from('match_scorecards').select('id, match_date, opposition, status').eq('id', scorecardId).maybeSingle();
    if (!card || (card as { status: string }).status !== 'completed') return { players: 0, synced: 0 };
    const c = card as { match_date: string; opposition: string | null };
    const { data: rows } = await admin.from('match_player_scores').select('*').eq('scorecard_id', scorecardId);

    const todo = ((rows ?? []) as PlayerRow[])
      .map((r) => ({ userId: r.user_id, stats: statsFromRow(r) }))
      .filter((r): r is { userId: string; stats: XiStats } => r.stats !== null);

    let synced = 0;
    for (let i = 0; i < todo.length; i += 5) {
      const out = await Promise.all(todo.slice(i, i + 5).map((t) =>
        syncPlayerToXi({ userId: t.userId, matchId: scorecardId, matchDate: c.match_date, opposition: c.opposition, stats: t.stats }).catch(() => null)));
      synced += out.filter((o) => o?.synced).length;
    }
    return { players: todo.length, synced };
  } catch (e) {
    console.error('[xi/sync] scorecard sync failed', e instanceof Error ? e.message : e);
    return { players: 0, synced: 0 };
  }
}
