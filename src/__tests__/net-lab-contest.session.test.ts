import { ballLabel, isLegalBall, points, sessionStats, winner, type PlayedBall } from '@/lib/net-lab/contest/session';
import type { BallCall, Outcome } from '@/lib/net-lab/contest/types';
import { flags } from '@/lib/net-lab/contest/flag';

const call = (outcome: Outcome, over: Partial<BallCall> = {}): PlayedBall['call'] => ({
  outcome, missing: [], reason: '', confidence: 0.9, needsConfirmation: false, extras: { noBall: false, wide: false },
  runsOffBat: 0, totalRuns: 0, wicket: null, review: null, flight: null, endedAt: null, evidence: { footMarginM: null, landingFrame: null, bounce: null }, ...over,
}) as PlayedBall['call'];
const played = (calls: PlayedBall['call'][]): PlayedBall[] => calls.map((c, i) => ({ index: i, call: c }));

const dot = () => call('dot');
const four = () => call('4', { runsOffBat: 4, totalRuns: 4 });
const six = () => call('6', { runsOffBat: 6, totalRuns: 6 });
const wide = () => call('wide', { extras: { noBall: false, wide: true }, totalRuns: 1 });
const noBallFour = () => call('no-ball', { extras: { noBall: true, wide: false }, runsOffBat: 4, totalRuns: 5 });
const bowled = () => call('bowled', { wicket: 'bowled' });

describe('session scoring', () => {
  it('counts runs with extras, wickets, dots and boundaries', () => {
    const s = sessionStats(played([four(), dot(), six(), bowled(), dot(), call('1', { runsOffBat: 1, totalRuns: 1 })]), 6);
    expect(s.runs).toBe(11);
    expect(s.wickets).toBe(1);
    expect(s.dots).toBe(2);
    expect(s.boundaries).toBe(2);
    expect(s.legalBalls).toBe(6);
    expect(s.done).toBe(true);
    expect(s.dotPercent).toBe(33);
  });

  it('a wide and a no-ball are extras, are not counted as balls, and are bowled again', () => {
    const s = sessionStats(played([wide(), noBallFour(), dot(), dot()]), 6);
    expect(s.deliveries).toBe(4);
    expect(s.legalBalls).toBe(2);
    expect(s.extras).toBe(2);
    expect(s.runs).toBe(6);
    expect(s.fours).toBe(1);
    expect(s.done).toBe(false);
    expect(s.ballsLeft).toBe(4);
    expect(isLegalBall('wide')).toBe(false);
    expect(isLegalBall('no-ball')).toBe(false);
  });

  it('is done at 6, 12 or 18 legal balls', () => {
    const balls = (n: number) => played(Array.from({ length: n }, dot));
    expect(sessionStats(balls(11), 12).done).toBe(false);
    expect(sessionStats(balls(12), 12).done).toBe(true);
    expect(sessionStats(balls(18), 18).done).toBe(true);
  });

  it('the bowler wins a tight over, the batter wins a big one, and a draw is possible', () => {
    const tight = sessionStats(played([dot(), dot(), bowled(), dot(), call('1', { runsOffBat: 1, totalRuns: 1 }), dot()]), 6);
    expect(winner(tight, 6).winner).toBe('bowler');
    const big = sessionStats(played([four(), six(), four(), dot(), call('2', { runsOffBat: 2, totalRuns: 2 }), call('1', { runsOffBat: 1, totalRuns: 1 })]), 6);
    expect(winner(big, 6).winner).toBe('batter');
    // 4 balls have a par of 5: five runs and no wicket is level
    const level = sessionStats(played([call('1', { runsOffBat: 1, totalRuns: 1 }), call('1', { runsOffBat: 1, totalRuns: 1 }), call('1', { runsOffBat: 1, totalRuns: 1 }), call('2', { runsOffBat: 2, totalRuns: 2 })]), 4);
    expect(winner(level, 4)).toEqual({ winner: 'draw', net: 5, par: 5 });
  });

  it('points go to both players and the winner gets a bonus', () => {
    const s = sessionStats(played([four(), dot(), bowled(), dot(), dot(), dot()]), 6);
    const v = winner(s, 6);
    const p = points(s, v);
    expect(p.bowler).toBeGreaterThan(p.batter);
    expect(v.winner).toBe('bowler');
  });

  it('labels each ball for the scoreboard', () => {
    expect([four(), six(), dot(), wide(), noBallFour(), bowled()].map(ballLabel)).toEqual(['4', '6', '•', 'Wd', 'Nb+4', 'W']);
  });
});

describe('the flag', () => {
  it('is off unless set to exactly true', () => {
    const was = process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED;
    delete process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED;
    expect(flags.contest()).toBe(false);
    process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED = '1';
    expect(flags.contest()).toBe(false);
    process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED = 'true';
    expect(flags.contest()).toBe(true);
    if (was === undefined) delete process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED; else process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED = was;
  });
});
