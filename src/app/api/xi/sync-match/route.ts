/**
 * POST /api/xi/sync-match
 *
 * Retry path for one signed-in player after a scorecard is completed (see syncScorecardToXi).
 * Body: match_id, the completed scorecard id. Date, opposition and stats are read from that card.
 * player_of_match and any stats in the body are ignored: player of the match is not recorded on
 * the scorecard, so this route never awards the +5 bonus or marks the player for The XI.
 *
 * Safe to call again: The XI is idempotent per (xi_user_id, match_id) and the Scores ledger
 * refuses a repeat of xi_match:<scorecardId>:<userId>, the same reference the scorecard close uses.
 *
 * Writes nothing else to the database beyond the Scores award.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, unauthorized } from '@/lib/utils/http';
import { loadCompletedScorecardPerformance, syncPlayerToXi } from '@/lib/xi/sync';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON body', 400);
  }

  const matchId = typeof body.match_id === 'string' ? body.match_id.trim() : '';
  if (!matchId || !UUID.test(matchId)) return fail('match_id must be a completed scorecard id', 400);

  const card = await loadCompletedScorecardPerformance(matchId, user.id);
  if (!card.ok) {
    const reasons: Record<typeof card.reason, { error: string; status: number }> = {
      not_found: { error: 'Match not found', status: 404 },
      not_completed: { error: 'This match is not completed yet', status: 409 },
      not_on_card: { error: 'You are not on this scorecard', status: 403 },
      no_performance: { error: 'No performance on this scorecard', status: 400 },
    };
    const r = reasons[card.reason];
    return fail(r.error, r.status);
  }

  const out = await syncPlayerToXi({
    userId: user.id,
    matchId: card.matchId,
    matchDate: card.matchDate,
    opposition: card.opposition,
    stats: card.stats,
  });

  if (!out.synced) {
    const reasons: Record<string, string> = {
      not_linked: 'Your The XI account is not linked yet. Open The XI from Community to link it.',
      account_locked: 'Your account is waiting for a parent to confirm.',
      xi_unavailable: 'The XI could not be reached. It will send on the next try.',
      profile_unavailable: 'Your profile could not be read.',
    };
    return NextResponse.json({ synced: false, reason: reasons[out.reason], code: out.reason }, { status: out.reason === 'account_locked' ? 403 : 202 });
  }

  return NextResponse.json({
    synced: true,
    fantasy_points: out.result.fantasy_points,
    rewards_points: out.result.rewards_points,
    new_wallet_balance: out.result.new_wallet_balance,
    tier_multiplier: out.result.tier_multiplier,
    breakdown: out.result.breakdown,
    scores_earned: out.scores,
  });
}
