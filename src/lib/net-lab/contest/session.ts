// Pure. The session over N balls: the live scoreboard, the end card, and the points that feed both profiles.
// A wide and a no-ball are extras and are bowled again, so the session is N legal balls however many deliveries it takes.

import type { BallCall, Outcome } from './types';

export const SESSION_BALLS = [6, 12, 18] as const;
export type SessionBalls = (typeof SESSION_BALLS)[number];
/** Runs a batting side is expected to make a ball in a balanced contest */
export const PAR_RUNS_PER_BALL = 1.25;
/** What a wicket costs the batter, in runs, when deciding the winner */
export const WICKET_VALUE = 5;
export const POINTS = { batterPerRun: 1, batterPerBoundary: 2, bowlerPerWicket: 8, bowlerPerDot: 1, win: 10 } as const;

/** What scoring needs from a ball. A stored row and a live call both fit. */
export type ScoredCall = { outcome: Outcome; extras: { noBall: boolean; wide: boolean }; runsOffBat: number; totalRuns: number; wicket: 'bowled' | 'caught' | 'lbw' | null };
export type ScoredBall = { index: number; call: ScoredCall };
export type PlayedBall = { index: number; call: BallCall & { outcome: Outcome } };
export type Legal = (o: Outcome) => boolean;
export const isLegalBall = (o: Outcome) => o !== 'wide' && o !== 'no-ball';

export type SessionStats = {
  deliveries: number;
  legalBalls: number;
  runs: number;
  extras: number;
  wickets: number;
  dots: number;
  boundaries: number;
  fours: number;
  sixes: number;
  runsPerBall: number;
  dotPercent: number;
  done: boolean;
  ballsLeft: number;
};

export function sessionStats(balls: ScoredBall[], total: number): SessionStats {
  let legal = 0, runs = 0, extras = 0, wickets = 0, dots = 0, fours = 0, sixes = 0;
  for (const { call } of balls) {
    runs += call.totalRuns;
    extras += (call.extras.noBall ? 1 : 0) + (call.extras.wide ? 1 : 0);
    if (call.wicket) wickets += 1;
    if (isLegalBall(call.outcome)) legal += 1;
    if (call.outcome === 'dot') dots += 1;
    if (call.runsOffBat === 4) fours += 1;
    if (call.runsOffBat === 6) sixes += 1;
  }
  const counted = Math.max(legal, 1);
  return {
    deliveries: balls.length, legalBalls: legal, runs, extras, wickets, dots, boundaries: fours + sixes, fours, sixes,
    runsPerBall: Math.round((runs / counted) * 100) / 100,
    dotPercent: legal ? Math.round((dots / legal) * 100) : 0,
    done: legal >= total, ballsLeft: Math.max(0, total - legal),
  };
}

export type Verdict = { winner: 'bowler' | 'batter' | 'draw'; net: number; par: number };

/** The batter wins by beating par after wickets are charged; the bowler wins by holding them under it. */
export function winner(stats: SessionStats, total: number): Verdict {
  const net = stats.runs - WICKET_VALUE * stats.wickets;
  const par = Math.round(PAR_RUNS_PER_BALL * total * 100) / 100;
  return { winner: net > par ? 'batter' : net < par ? 'bowler' : 'draw', net, par };
}

export function points(stats: SessionStats, v: Verdict): { bowler: number; batter: number } {
  const batter = stats.runs * POINTS.batterPerRun + stats.boundaries * POINTS.batterPerBoundary + (v.winner === 'batter' ? POINTS.win : 0);
  const bowler = stats.wickets * POINTS.bowlerPerWicket + stats.dots * POINTS.bowlerPerDot + (v.winner === 'bowler' ? POINTS.win : 0);
  return { bowler, batter };
}

/** The label on the scoreboard for one ball: "4", "W", "Wd", "Nb+4", "•" */
export function ballLabel(call: ScoredCall): string {
  if (call.wicket) return 'W';
  if (call.outcome === 'wide') return 'Wd';
  if (call.outcome === 'no-ball') return call.runsOffBat ? `Nb+${call.runsOffBat}` : 'Nb';
  if (call.outcome === 'dot') return '•';
  return call.outcome;
}

/** Pitch map: where each ball pitched, for the end card (x off side positive, y along the pitch). */
export function pitchMap(balls: PlayedBall[]): Array<{ x: number; y: number; outcome: Outcome }> {
  return balls.flatMap((b) => (b.call.evidence.bounce ? [{ ...b.call.evidence.bounce, outcome: b.call.outcome }] : []));
}

/** Wagon wheel: where each shot ended up, for the end card. */
export function wagonWheel(balls: PlayedBall[]): Array<{ x: number; y: number; runs: number; outcome: Outcome }> {
  return balls.flatMap((b) => (b.call.endedAt && b.call.flight ? [{ x: b.call.endedAt.x, y: b.call.endedAt.y, runs: b.call.runsOffBat, outcome: b.call.outcome }] : []));
}
