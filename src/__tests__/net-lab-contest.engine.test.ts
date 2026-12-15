import { decide, marginConfidence, reviewLbw } from '@/lib/net-lab/contest/engine';
import { OUTCOMES, type BallInput, type Delivery, type Field, type Fielder } from '@/lib/net-lab/contest/types';
import { presetField, FIELD_PRESETS } from '@/lib/net-lab/contest/presets';
import { LOW_CONFIDENCE, POPPING_CREASE_Y_BOWLER, STUMP_HALF_WIDTH } from '@/lib/net-lab/contest/constants';

const behind = presetField('balanced').fielders.filter((f) => f.role !== 'fielder');
const at = (id: string, dist: number, deg: number): Fielder => ({ id, role: 'fielder', label: id, x: dist * Math.sin((deg * Math.PI) / 180), y: dist * Math.cos((deg * Math.PI) / 180) });
const field = (...f: Fielder[]): Field => ({ name: 'test', fielders: [...f, ...behind] });

const open = field(at('long-on', 60, -20), at('deep-cover', 60, 60));
const midOn = field(at('mid-on', 30, -20));
const legSide = field(at('fine-leg', 35, -160));

const delivery: Delivery = { paceMs: 36, bounce: { x: 0.1, y: -4 }, atBatter: { x: 0.2, z: 0.8 }, projected: { x: 0.6, z: 0.5 }, confidence: 0.95 };
const legalFoot = { rearEdgeY: POPPING_CREASE_Y_BOWLER + 0.12, confidence: 0.95 };
const overFoot = { rearEdgeY: POPPING_CREASE_Y_BOWLER - 0.15, confidence: 0.95 };
const hit = (speed: number, dirDeg: number, launchDeg: number, contact: 'bat' | 'edge' = 'bat') =>
  ({ offered: true, contact, exit: { speed, dirDeg, launchDeg, confidence: 0.9 } }) as const;
const ball = (over: Partial<BallInput> = {}): BallInput => ({ delivery, foot: legalFoot, shot: { offered: false, contact: 'none' }, ...over });

describe('extras', () => {
  it('no-ball: front foot over the crease, with the landing frame as evidence', () => {
    const c = decide(ball({ foot: { ...overFoot, frame: 41 } }), open);
    expect(c.outcome).toBe('no-ball');
    expect(c.extras.noBall).toBe(true);
    expect(c.totalRuns).toBe(1);
    expect(c.evidence.landingFrame).toBe(41);
    expect(c.evidence.footMarginM).toBeLessThan(0);
  });

  it('on the line is legal', () => {
    const c = decide(ball({ foot: { rearEdgeY: POPPING_CREASE_Y_BOWLER, confidence: 0.95 } }), open);
    expect(c.extras.noBall).toBe(false);
  });

  it('no-ball + 4: runs off the bat are added to the penalty', () => {
    const c = decide(ball({ foot: overFoot, shot: hit(32, 36, 3) }), open);
    expect(c.outcome).toBe('no-ball');
    expect(c.runsOffBat).toBe(4);
    expect(c.totalRuns).toBe(5);
    expect(c.reason).toMatch(/4 off the bat/);
  });

  it('cannot be caught off a no-ball: the same shot that is caught off a legal ball scores nothing out', () => {
    const shot = hit(26, -20, 28);
    expect(decide(ball({ shot }), midOn).outcome).toBe('caught');
    const nb = decide(ball({ foot: overFoot, shot }), midOn);
    expect(nb.outcome).toBe('no-ball');
    expect(nb.wicket).toBeNull();
  });

  it('cannot be bowled off a no-ball', () => {
    const through = { ...delivery, projected: { x: 0.02, z: 0.4 } };
    expect(decide(ball({ delivery: through }), open).outcome).toBe('bowled');
    const c = decide(ball({ delivery: through, foot: overFoot }), open);
    expect(c.outcome).toBe('no-ball');
    expect(c.wicket).toBeNull();
  });

  it('wide down the leg side with no shot', () => {
    const c = decide(ball({ delivery: { ...delivery, atBatter: { x: -0.95, z: 0.9 }, projected: { x: -0.95, z: 0.9 } } }), open);
    expect(c.outcome).toBe('wide');
    expect(c.extras.wide).toBe(true);
    expect(c.totalRuns).toBe(1);
    expect(c.reason).toMatch(/leg side/);
  });

  it('wide outside off, but not if the batter plays at it', () => {
    const wideOff = { ...delivery, atBatter: { x: 1.4, z: 0.9 }, projected: { x: 1.4, z: 0.9 } };
    expect(decide(ball({ delivery: wideOff }), open).outcome).toBe('wide');
    expect(decide(ball({ delivery: wideOff, shot: { offered: true, contact: 'none' } }), open).outcome).toBe('dot');
  });

  it('cannot be bowled, caught or out LBW off a wide', () => {
    const wideOff = { ...delivery, atBatter: { x: 1.4, z: 0.9 }, projected: { x: 1.4, z: 0.9 } };
    const c = decide(ball({ delivery: wideOff }), open);
    expect(c.wicket).toBeNull();
  });

  it('no-ball beats wide when both apply', () => {
    const wideOff = { ...delivery, atBatter: { x: 1.4, z: 0.9 }, projected: { x: 1.4, z: 0.9 } };
    const c = decide(ball({ delivery: wideOff, foot: overFoot }), open);
    expect(c.outcome).toBe('no-ball');
    expect(c.extras.wide).toBe(false);
  });
});

describe('shots against the field', () => {
  it('caught at mid-on', () => {
    const c = decide(ball({ shot: hit(26, -20, 28) }), midOn);
    expect(c.outcome).toBe('caught');
    expect(c.wicket).toBe('caught');
    expect(c.reason).toMatch(/mid-on/);
    expect(c.endedAt?.kind).toBe('caught');
  });

  it('top edge, taken by the keeper', () => {
    const c = decide(ball({ shot: hit(15, 170, 60, 'edge') }), legSide);
    expect(c.outcome).toBe('caught');
    expect(c.reason).toMatch(/Edged/);
    expect(c.endedAt?.fielderId).toBe('wk');
  });

  it('four along the ground through the gap', () => {
    const c = decide(ball({ shot: hit(32, 36, 3) }), open);
    expect(c.outcome).toBe('4');
    expect(c.runsOffBat).toBe(4);
    expect(c.endedAt?.kind).toBe('boundary');
  });

  it('six over long-on', () => {
    const c = decide(ball({ shot: hit(38, -18, 30) }), field(at('long-on', 62, -20)));
    expect(c.outcome).toBe('6');
    expect(c.reason).toMatch(/on the full/);
  });

  it('a lofted drive that a fielder can reach is caught, one over his head is not', () => {
    const f = field(at('long-on', 62, -20));
    expect(decide(ball({ shot: hit(34, -20, 35) }), f).outcome).toBe('caught');
    expect(decide(ball({ shot: hit(36, -20, 35) }), f).outcome).toBe('6');
  });

  it('three into the deep on a big ground', () => {
    const c = decide(ball({ shot: hit(21, -30, 3) }), field(at('deep-cover', 55, 55)), { boundaryRadius: 75 });
    expect(c.outcome).toBe('3');
    expect(c.runsOffBat).toBe(3);
  });

  it('two to the deep fielder, then a single, by how far the ball goes', () => {
    const deep = field(at('deep-mid', 55, -60), at('deep-cover', 55, 55));
    expect(decide(ball({ shot: hit(25, -30, 3) }), deep).outcome).toBe('2');
    expect(decide(ball({ shot: hit(20, 40, 3) }), deep).outcome).toBe('1');
  });

  it('a hard drive straight to a fielder is a dot, too quick to run', () => {
    const c = decide(ball({ shot: hit(30, -20, 2) }), field(at('mid-on', 25, -20)));
    expect(c.outcome).toBe('dot');
    expect(c.reason).toMatch(/too quick to run/);
  });

  it('a defensive push is a dot', () => {
    const c = decide(ball({ shot: hit(2.5, 5, 0) }), open);
    expect(c.outcome).toBe('dot');
    expect(c.reason).toMatch(/Defended/);
  });

  it('the same shot is different against different fields', () => {
    const shot = hit(32, 36, 3);
    const attacking = decide(ball({ shot }), presetField('attacking'));
    const death = decide(ball({ shot }), presetField('t20-death'));
    expect(attacking.outcome).not.toBeNull();
    expect(death.outcome).not.toBeNull();
    expect(`${attacking.outcome}:${attacking.reason}`).not.toBe(`${death.outcome}:${death.reason}`);
  });

  it('every preset has 9 fielders, a keeper and the bowler', () => {
    for (const p of FIELD_PRESETS) {
      const f = presetField(p);
      expect(f.fielders).toHaveLength(11);
      expect(f.fielders.filter((x) => x.role === 'keeper')).toHaveLength(1);
      expect(f.fielders.filter((x) => x.role === 'bowler')).toHaveLength(1);
    }
  });
});

describe('bowled and the stumps', () => {
  it('bowled through the gate, confirmed by the stumps', () => {
    const c = decide(ball({ delivery: { ...delivery, projected: { x: 0.02, z: 0.4 } }, shot: { offered: true, contact: 'none' }, stumpsDisturbed: true }), open);
    expect(c.outcome).toBe('bowled');
    expect(c.wicket).toBe('bowled');
    expect(c.confidence).toBeGreaterThanOrEqual(0.9);
  });

  it('missing leg stump by a little is a dot, not bowled', () => {
    const c = decide(ball({ delivery: { ...delivery, projected: { x: -0.2, z: 0.4 } } }), open);
    expect(c.outcome).toBe('dot');
  });

  it('a ball that goes over the stumps is a dot', () => {
    const c = decide(ball({ delivery: { ...delivery, projected: { x: 0, z: 0.95 } } }), open);
    expect(c.outcome).toBe('dot');
  });

  it('the tracker and the stumps disagreeing lowers the confidence and asks for a review', () => {
    const c = decide(ball({ delivery: { ...delivery, confidence: 0.8, projected: { x: 0.1, z: 0.4 } }, stumpsDisturbed: false }), open);
    expect(c.outcome).toBe('bowled');
    expect(c.needsConfirmation).toBe(true);
  });
});

describe('LBW', () => {
  const pad = (x: number, z = 0.4) => ({ offered: false, contact: 'pad' as const, impact: { x, z, confidence: 0.9 } });
  const lbwDelivery = (over: Partial<Delivery> = {}): Delivery => ({ ...delivery, bounce: { x: 0.05, y: -5 }, projected: { x: 0.03, z: 0.4 }, ...over });

  it('out: pitched in line, hit in line, hitting the stumps, with a three-step review', () => {
    const c = decide(ball({ delivery: lbwDelivery(), shot: pad(0.02) }), open);
    expect(c.outcome).toBe('lbw');
    expect(c.wicket).toBe('lbw');
    expect(c.review?.pitching.verdict).toBe('out');
    expect(c.review?.impact.verdict).toBe('out');
    expect(c.review?.wicket.verdict).toBe('out');
    expect(c.review?.umpiresCall).toBe(false);
  });

  it('not out: pitched outside leg', () => {
    const c = decide(ball({ delivery: lbwDelivery({ bounce: { x: -0.4, y: -5 } }), shot: pad(0.02) }), open);
    expect(c.outcome).toBe('dot');
    expect(c.review?.final).toBe('not-out');
    expect(c.reason).toMatch(/Pitched outside leg/);
  });

  it('out when it pitched outside off and was hit in line', () => {
    const c = decide(ball({ delivery: lbwDelivery({ bounce: { x: 0.5, y: -5 } }), shot: pad(0.03) }), open);
    expect(c.outcome).toBe('lbw');
    expect(c.review?.pitching.zone).toBe('outside-off');
  });

  it('not out: hit outside off with a shot offered', () => {
    const c = decide(ball({ delivery: lbwDelivery(), shot: { offered: true, contact: 'pad', impact: { x: 0.3, z: 0.4, confidence: 0.9 } } }), open);
    expect(c.outcome).toBe('dot');
    expect(c.reason).toMatch(/outside off with a shot offered/);
  });

  it('out when hit outside off but no shot was offered', () => {
    const c = decide(ball({ delivery: lbwDelivery({ projected: { x: 0.05, z: 0.4 } }), shot: pad(0.3) }), open);
    expect(c.outcome).toBe('lbw');
  });

  it("umpire's call on the stumps: stays out when the on-field call is out, with low confidence", () => {
    const d = lbwDelivery({ projected: { x: STUMP_HALF_WIDTH + 0.02, z: 0.4 } });
    const c = decide(ball({ delivery: d, shot: pad(0.02) }), open);
    expect(c.review?.wicket.verdict).toBe('umpires-call');
    expect(c.review?.umpiresCall).toBe(true);
    expect(c.outcome).toBe('lbw');
    expect(c.needsConfirmation).toBe(true);
  });

  it("umpire's call stays not out when the on-field call was not out", () => {
    const d = lbwDelivery({ projected: { x: STUMP_HALF_WIDTH + 0.02, z: 0.4 } });
    const c = decide(ball({ delivery: d, shot: pad(0.02) }), open, { onFieldCall: 'not-out' });
    expect(c.outcome).toBe('dot');
    expect(c.review?.final).toBe('not-out');
  });

  it('missing the stumps by more than the margin is clearly not out', () => {
    const r = reviewLbw(0.05, { x: 0.02, z: 0.4 }, { x: 0.3, z: 0.4 }, false, 'out');
    expect(r.wicket.verdict).toBe('not-out');
    expect(r.final).toBe('not-out');
    expect(r.umpiresCall).toBe(false);
  });

  it('cannot be LBW off a no-ball', () => {
    const c = decide(ball({ delivery: lbwDelivery(), foot: overFoot, shot: pad(0.02) }), open);
    expect(c.outcome).toBe('no-ball');
    expect(c.wicket).toBeNull();
  });
});

describe('confidence and what is missing', () => {
  it('never invents a number: a missing input gives no outcome and says what is missing', () => {
    const c = decide({ delivery: null, foot: null, shot: null }, open);
    expect(c.outcome).toBeNull();
    expect(c.missing).toEqual(['the delivery', 'the front foot', 'what the batter did']);
    expect(c.needsConfirmation).toBe(true);
  });

  it('a bat shot without its exit speed and direction is missing, not guessed', () => {
    const c = decide(ball({ shot: { offered: true, contact: 'bat', exit: null } }), open);
    expect(c.outcome).toBeNull();
    expect(c.missing).toContain('the shot speed and direction');
  });

  it('a foot that is barely over the line is a low-confidence no-ball to confirm', () => {
    const c = decide(ball({ foot: { rearEdgeY: POPPING_CREASE_Y_BOWLER - 0.005, confidence: 0.9 } }), open);
    expect(c.outcome).toBe('no-ball');
    expect(c.confidence).toBeLessThan(LOW_CONFIDENCE);
    expect(c.needsConfirmation).toBe(true);
  });

  it('a clear call is not flagged', () => {
    const c = decide(ball({ foot: overFoot }), open);
    expect(c.needsConfirmation).toBe(false);
    expect(c.confidence).toBeGreaterThan(0.8);
  });

  it('margin confidence runs from a coin flip on the line to certain well past it', () => {
    expect(marginConfidence(0, 0.1)).toBeCloseTo(0.5);
    expect(marginConfidence(1, 0.1)).toBeGreaterThan(0.99);
  });

  it('every ball gets exactly one of the eleven outcomes', () => {
    const calls = [
      decide(ball({ foot: overFoot }), open), decide(ball({ delivery: { ...delivery, atBatter: { x: 1.4, z: 0.9 } } }), open), decide(ball(), open),
      decide(ball({ shot: hit(20, 40, 3) }), field(at('deep-mid', 55, -60), at('deep-cover', 55, 55))),
      decide(ball({ shot: hit(25, -30, 3) }), field(at('deep-mid', 55, -60), at('deep-cover', 55, 55))),
      decide(ball({ shot: hit(21, -30, 3) }), field(at('deep-cover', 55, 55)), { boundaryRadius: 75 }),
      decide(ball({ shot: hit(32, 36, 3) }), open), decide(ball({ shot: hit(38, -18, 30) }), field(at('long-on', 62, -20))),
      decide(ball({ delivery: { ...delivery, projected: { x: 0, z: 0.4 } } }), open), decide(ball({ shot: hit(26, -20, 28) }), midOn),
      decide(ball({ delivery: { ...delivery, bounce: { x: 0.05, y: -5 }, projected: { x: 0.03, z: 0.4 } }, shot: { offered: false, contact: 'pad', impact: { x: 0.02, z: 0.4, confidence: 0.9 } } }), open),
    ].map((c) => c.outcome);
    expect(calls.every((o) => o !== null && (OUTCOMES as readonly string[]).includes(o))).toBe(true);
    expect(new Set(calls)).toEqual(new Set(OUTCOMES));
  });
});
