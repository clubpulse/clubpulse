/** @jest-environment node */
// A played shot, a block and a leave are replayed only for someone on this ball's own batter motion; for everyone else nothing changes.
import { decide } from '@/lib/net-lab/contest/engine';
import { SCENARIOS } from '@/lib/net-lab/contest/scenarios';
import { drsTrack, formatFor } from '@/lib/net-lab/contest/view';

const call = (id: string) => { const sc = SCENARIOS.find((s) => s.id === id)!; return decide(sc.input, sc.field, formatFor('t20')); };

describe('replay of played and left balls', () => {
  it('a shot is not a replay for anyone not on their own motion', () => {
    expect(drsTrack(call('four'))).toBeNull();
    expect(drsTrack(call('dot-left'))).toBeNull();
  });
  it('a played ball is a bat replay and a left one a leave, for their own motion', () => {
    const four = drsTrack(call('four'), true), left = drsTrack(call('dot-left'), true);
    expect(four?.mode).toBe('bat'); expect(left?.mode).toBe('leave');
    // the ball reaches the batter's end at a real height in both
    expect(four!.impact!.h).toBeGreaterThanOrEqual(0); expect(left!.impact!.h).toBeGreaterThanOrEqual(0);
  });
  it('lbw, bowled and wide keep their own replays whoever is watching', () => {
    for (const id of ['lbw', 'bowled', 'wide']) { const sc = SCENARIOS.find((s) => s.id === id); if (!sc) continue; const c = decide(sc.input, sc.field, formatFor('t20')); expect(drsTrack(c, true)?.mode).toBe(drsTrack(c)?.mode); }
  });
});
