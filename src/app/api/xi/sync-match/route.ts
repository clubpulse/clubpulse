/**
 * POST /api/xi/sync-match
 *
 * Sends the signed-in player's performance for one match to The XI (flat schema) and, the first time for that match,
 * credits Scores: +3 (+5 more for player of the match). Also run for everyone on a scorecard when it is completed
 * (see syncScorecardToXi), so this route is the manual / retry path. Safe to call again: The XI is idempotent per
 * (xi_user_id, match_id) and the Scores ledger refuses a repeat of xi_match:<match_id>:<user_id>.
 *
 * Body: match_id, match_date (YYYY-MM-DD), opposition?, player_of_match?, and either the flat fields
 *   (runs_scored, balls_faced, fours, sixes, overs_bowled, runs_conceded, wickets, catches, run_outs, stumpings)
 *   or the older nested batting / bowling / fielding objects.
 *
 * Writes nothing else to the database beyond the Scores award (the old per-match tables and wallet writes are gone).
 */

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, unauthorized } from '@/lib/utils/http';
import { syncPlayerToXi, type XiStats } from '@/lib/xi/sync';

type Body = Record<string, unknown> & {
  batting?: { runs?: number; balls?: number; fours?: number; sixes?: number };
  bowling?: { overs?: number; runs?: number; wickets?: number };
  fielding?: { catches?: number; run_outs?: number; stumpings?: number };
};

const count = (v: unknown): number | null => {
  if (v === undefined || v === null) return 0;
  const x = Number(v);
  return Number.isInteger(x) && x >= 0 && x <= 10000 ? x : null;
};

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return fail('Invalid JSON body', 400);
  }

  const matchId = typeof body.match_id === 'string' ? body.match_id.trim() : '';
  const matchDate = typeof body.match_date === 'string' ? body.match_date.trim() : '';
  if (!matchId) return fail('match_id is required', 400);
  if (!/^\d{4}-\d{2}-\d{2}/.test(matchDate)) return fail('match_date is required (YYYY-MM-DD)', 400);

  const b = body.batting, w = body.bowling, f = body.fielding;
  const pick = (flat: unknown, nested: unknown) => (flat !== undefined ? flat : nested);
  const parsed = {
    runs_scored: count(pick(body.runs_scored, b?.runs)),
    balls_faced: count(pick(body.balls_faced, b?.balls)),
    fours: count(pick(body.fours, b?.fours)),
    sixes: count(pick(body.sixes, b?.sixes)),
    runs_conceded: count(pick(body.runs_conceded, w?.runs)),
    wickets: count(pick(body.wickets, w?.wickets)),
    catches: count(pick(body.catches, f?.catches)),
    run_outs: count(pick(body.run_outs, f?.run_outs)),
    stumpings: count(pick(body.stumpings, f?.stumpings)),
  };
  if (Object.values(parsed).some((v) => v === null)) return fail('Stats must be non-negative whole numbers', 400);
  const overs = Number(pick(body.overs_bowled, w?.overs) ?? 0);
  if (!Number.isFinite(overs) || overs < 0 || overs > 100) return fail('overs_bowled must be a number', 400);

  const stats = { ...(parsed as Required<{ [K in keyof typeof parsed]: number }>), overs_bowled: overs } as XiStats;
  if (!Object.values(stats).some((v) => (v ?? 0) > 0)) return fail('At least one batting, bowling or fielding stat is required', 400);

  const out = await syncPlayerToXi({
    userId: user.id,
    matchId,
    matchDate,
    opposition: typeof body.opposition === 'string' ? body.opposition : null,
    stats,
    playerOfMatch: body.player_of_match === true,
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
