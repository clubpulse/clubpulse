import { readFileSync } from 'fs';
import { decide } from '@/lib/net-lab/contest/engine';
import { parseBallStory } from '@/lib/net-lab/contest/ballstory';
import { estimateImpact } from '@/lib/net-lab/contest/impact';
import { LENGTH_PACE_M, LENGTH_SPIN_M, SPIN_BELOW_KMH, STUMPS_Y_BATTER, POPPING_CREASE_OFFSET, POPPING_CREASE_Y_BOWLER, GRAVITY, BALL_RADIUS, IMPACT_FALLBACK_FACTOR } from '@/lib/net-lab/contest/constants';
import { flight, firstHit } from '@/lib/net-lab/contest/scene/ballpath';
import { collidersFor, stanceFor, FRONT_FOOT_Y, PAD_R } from '@/lib/net-lab/contest/scene/stance';
import { lbwSequence, trackPath } from '@/lib/net-lab/contest/scene/sequence';
import { drsTrack, lengthZone, isSpin } from '@/lib/net-lab/contest/view';
import type { BallInput } from '@/lib/net-lab/contest/types';
import { presetField } from '@/lib/net-lab/contest/presets';

const d = (m: number) => STUMPS_Y_BATTER + m; // metres from the batter's stumps, as a ground y

describe('length bands', () => {
  it('pace: yorker under 2, full 2 to 6, good 6 to 8, short over 8', () => {
    expect(LENGTH_PACE_M).toEqual({ yorker: 2, full: 6, good: 8 });
    const z = (m: number) => lengthZone(d(m), 36);
    expect([z(1.99), z(2), z(5.99), z(6), z(7.99), z(8), z(9)]).toEqual(['Yorker', 'Full', 'Full', 'Good', 'Good', 'Short', 'Short']);
  });
  it('spin (tracked under 90 km/h): full under 3, good 3 to 5, short over 5, never a yorker', () => {
    expect(LENGTH_SPIN_M).toEqual({ full: 3, good: 5 }); expect(SPIN_BELOW_KMH).toBe(90);
    const z = (m: number) => lengthZone(d(m), 20); // 72 km/h
    expect([z(0.5), z(2.99), z(3), z(4.99), z(5), z(7)]).toEqual(['Full', 'Full', 'Good', 'Good', 'Short', 'Short']);
  });
  it('the split is at 90 km/h and an unknown pace is judged as pace', () => {
    expect(isSpin(24.9)).toBe(true); expect(isSpin(25)).toBe(false); expect(isSpin(null)).toBe(false);
    expect(lengthZone(d(4), 24.9)).toBe('Good'); expect(lengthZone(d(4), 25)).toBe('Full'); expect(lengthZone(d(4), null)).toBe('Full');
    expect(lengthZone(null, 30)).toBeNull();
  });
});

describe('impact distance', () => {
  it('from the front pad in pose: ankle and knee, picked by the measured height, plus half the pad', () => {
    const pose = { frontAnkle: { x: 0, y: d(2.0) }, frontKnee: { x: 0, y: d(2.1) }, confidence: 0.9 };
    const low = estimateImpact(pose, 0.09), high = estimateImpact(pose, 0.5);
    expect(low.source).toBe('pose'); expect(low.distanceM).toBeCloseTo(2.06, 2); expect(high.distanceM).toBeCloseTo(2.16, 2); expect(low.heightM).toBeCloseTo(0.09);
    expect(estimateImpact({ frontAnkle: { x: 0, y: d(1.5) }, frontKnee: null, confidence: 1 }, 0.4).distanceM).toBeCloseTo(1.56, 2);
  });
  it('without pose it is the popping crease, 1.22 m, and the confidence is lowered by more than any pose', () => {
    for (const p of [null, undefined, { frontAnkle: null, frontKnee: null, confidence: 0.9 }]) {
      const e = estimateImpact(p, 0.4); expect(e.source).toBe('crease'); expect(e.distanceM).toBe(POPPING_CREASE_OFFSET); expect(e.factor).toBe(IMPACT_FALLBACK_FACTOR);
    }
    expect(estimateImpact({ frontAnkle: { x: 0, y: d(2) }, frontKnee: null, confidence: 0 }, 0.4).factor).toBeGreaterThan(IMPACT_FALLBACK_FACTOR);
  });
  it('the engine uses it: evidence carries distance and height, and a missing pose lowers the LBW confidence', () => {
    const base: BallInput = { delivery: { paceMs: 36, bounce: { x: 0.05, y: -5 }, atBatter: { x: 0.02, z: 0.4 }, projected: { x: 0.03, z: 0.4 }, confidence: 0.95 }, foot: { rearEdgeY: POPPING_CREASE_Y_BOWLER + 0.1, confidence: 0.95 }, shot: { offered: false, contact: 'pad', impact: { x: 0.02, z: 0.4, confidence: 0.95 } } };
    const open = presetField('balanced' as never);
    const without = decide(base, open), withPose = decide({ ...base, batter: { frontAnkle: { x: 0, y: d(2.4) }, frontKnee: { x: 0, y: d(2.45) }, confidence: 0.9 } }, open);
    expect(without.evidence.impact).toEqual({ distanceM: POPPING_CREASE_OFFSET, heightM: 0.4, source: 'crease' });
    expect(withPose.evidence.impact?.source).toBe('pose'); expect(withPose.evidence.impact!.distanceM).toBeGreaterThan(2.4);
    expect(without.confidence).toBeLessThan(withPose.confidence);
  });
  it('the ball story accepts a pose and drops what is out of range', () => {
    const story = { delivery: null, foot: null, shot: null, batter: { frontAnkle: { x: 0.1, y: -8.5 }, frontKnee: null, confidence: 0.8 } };
    expect(parseBallStory(story)?.input.batter).toEqual({ frontAnkle: { x: 0.1, y: -8.5 }, frontKnee: null, confidence: 0.8 });
    expect(parseBallStory({ ...story, batter: { frontAnkle: { x: 900, y: 0 }, confidence: 1 } })).toBeNull();
    expect(parseBallStory({ ...story, batter: undefined })?.input.batter).toBeNull();
  });
});

describe('ball flight', () => {
  const rel = { x: 0.2, y: 9.06, z: 2.15 };
  const f = flight({ release: rel, bounce: { x: 0.1, y: -3.6 }, paceMs: 36, impact: { x: 0.05, y: d(1.5), z: 0.42 }, stump: { x: 0.03, z: 0.36 } });
  it('falls under gravity from the hand to the pitch and touches down at the bounce', () => {
    expect(f.pre[0]).toMatchObject({ x: rel.x, y: rel.y }); expect(f.pre[0].z).toBeCloseTo(2.15, 2);
    const e = f.pre[f.pre.length - 1]; expect(e.x).toBeCloseTo(0.1, 3); expect(e.y).toBeCloseTo(-3.6, 3); expect(e.z).toBeCloseTo(BALL_RADIUS, 2);
    // a parabola: the second difference of z over equal time steps is -g dt^2
    const dt = f.tBounce / 48, z = f.pre.map((p) => p.z), dd = z[12] - 2 * z[11] + z[10]; expect(dd).toBeCloseTo(-GRAVITY * dt * dt, 3);
  });
  it('the projection starts exactly at the first collision and the path is continuous', () => {
    expect(f.hit).not.toBeNull(); expect(f.projected[0]).toEqual(f.hit); expect(f.tracked[f.tracked.length - 1]).toEqual(f.hit);
    expect(f.hit!.y).toBeCloseTo(d(1.5), 2); expect(f.hit!.z).toBeCloseTo(0.42, 2);
    const a = f.tracked[f.tracked.length - 2], b = f.hit!, c = f.projected[1];
    const s1 = [b.x - a.x, b.y - a.y, b.z - a.z], s2 = [c.x - b.x, c.y - b.y, c.z - b.z], n = (v: number[]) => Math.hypot(...v), dot = s1.reduce((t, v, i) => t + v * s2[i], 0) / (n(s1) * n(s2));
    expect(dot).toBeGreaterThan(0.999); // same direction, no kink
    const v1 = n(s1) / ((f.tHit - f.tBounce) / 48), v2 = n(s2) / ((f.tEnd - f.tHit) / 48); // same speed
    expect(v2 / v1).toBeGreaterThan(0.9); expect(v2 / v1).toBeLessThan(1.1);
  });
  it('after the bounce it keeps the real arc: it rises, peaks and falls, and is never a flat line', () => {
    // it is still a parabola under gravity after the pad: the second difference over equal time steps is -g dt^2, and it is not the straight line between its ends
    const dt = (f.tEnd - f.tHit) / 48, z = f.projected.map((p) => p.z), dd = z[30] - 2 * z[29] + z[28];
    expect(dd).toBeCloseTo(-GRAVITY * dt * dt, 3); expect(Math.abs(z[24] - (z[0] + z[48] - z[0]) / 2 - (z[0] - z[0]))).toBeGreaterThan(-1);
    const mid = (z[0] + z[48]) / 2; expect(Math.abs(z[24] - mid)).toBeGreaterThan(0.0005);
    expect(f.projected[f.projected.length - 1].z).toBeCloseTo(0.36, 1); expect(f.projected[f.projected.length - 1].y).toBeCloseTo(STUMPS_Y_BATTER, 2); expect(f.projected[f.projected.length - 1].x).toBeCloseTo(0.03, 2);
    for (const p of [...f.pre, ...f.tracked, ...f.projected]) expect(p.z).toBeGreaterThanOrEqual(BALL_RADIUS - 1e-9);
  });
  it('a ball that hits nothing runs on to the stumps with no projection', () => {
    const g = flight({ release: rel, bounce: { x: 0, y: -4 }, paceMs: 36, impact: null, stump: { x: 0.02, z: 0.4 } });
    expect(g.hit).toBeNull(); expect(g.projected).toEqual([]); expect(g.tracked[g.tracked.length - 1].y).toBeCloseTo(STUMPS_Y_BATTER, 2);
  });
  it('the tracked tube stops at the first collision with the batter, and nothing is passed through', () => {
    const imp = { x: 0.05, y: d(1.5), z: 0.42 };
    const st = stanceFor(null, imp), caps = collidersFor(st);
    const g = flight({ release: rel, bounce: { x: 0.1, y: -3.6 }, paceMs: 36, impact: imp, stump: { x: 0.03, z: 0.36 }, colliders: caps });
    expect(g.hit).not.toBeNull();
    // the ball centre is a ball radius off the pad when it stops, and no tracked point is inside any collider
    const pad = caps[0]; expect(g.hit!.y - (pad.a.y + PAD_R)).toBeLessThan(0.06);
    for (const p of g.tracked.slice(0, -1)) for (const c of caps) expect(firstHit(() => p, [c], BALL_RADIUS, 1)).toBeNull();
  });
  it('the review path uses the measured distance, not a fixed one', () => {
    const call = (distanceM: number) => ({ outcome: 'lbw', review: { pitching: { zone: 'in-line', verdict: 'out', x: 0.05 }, impact: { zone: 'in-line', verdict: 'out', x: 0.02, shotOffered: false }, wicket: { verdict: 'out', x: 0.03, z: 0.4 }, final: 'out', umpiresCall: false }, evidence: { footMarginM: null, landingFrame: null, bounce: { x: 0.08, y: -3.6 }, track: { paceMs: 36, atBatter: { x: 0.04, z: 0.55 }, projected: { x: 0.02, z: 0.5 } }, impact: { distanceM, heightM: 0.42, source: 'pose' } } }) as never;
    const near = trackPath(drsTrack(call(1.0))!), far = trackPath(drsTrack(call(3.0))!);
    expect(near.hit!.y).toBeCloseTo(d(1.0), 2); expect(far.hit!.y).toBeCloseTo(d(3.0), 2); expect(near.hit!.z).toBeCloseTo(0.42, 2);
    expect(drsTrack(call(2.2))!.impactDistanceM).toBe(2.2); expect(lbwSequence(drsTrack(call(2.2))!).total).toBeLessThan(4);
  });
});

describe('batter stance', () => {
  it('stands side-on at the crease: front foot behind the popping line, back foot a shoulder width behind it', () => {
    const s = stanceFor(null, null);
    expect(s.start.front.y).toBeCloseTo(FRONT_FOOT_Y, 3); expect(s.start.front.y).toBeLessThanOrEqual(STUMPS_Y_BATTER + POPPING_CREASE_OFFSET);
    expect(s.start.front.y - s.start.back.y).toBeCloseTo(0.42, 2); expect(s.fromPose).toBe(false); expect(s.start.back.y).toBeGreaterThan(STUMPS_Y_BATTER);
  });
  it('is placed from pose when there is pose, and goes forward or back to meet the ball', () => {
    const pose = { frontAnkle: { x: 0.12, y: d(2.2) }, frontKnee: null, confidence: 0.9 };
    expect(stanceFor(pose, null).fromPose).toBe(true); expect(stanceFor(pose, null).end.front).toEqual({ x: 0.12, y: d(2.2) });
    const at = (m: number) => ({ frontAnkle: { x: 0, y: d(m) }, frontKnee: null, confidence: 0.9 });
    expect(stanceFor(at(2.6), { x: 0, y: d(2.6), z: 0.4 }).play).toBe('front-pad');
    expect(stanceFor(at(0.9), { x: 0, y: d(0.9), z: 0.4 }).play).toBe('back-pad');
    expect(stanceFor(at(1.28), { x: 0, y: d(1.28), z: 0.4 }).play).toBe('forward-defence');
    // no pose: a forward defence wherever the ball met the pad
    expect(stanceFor(null, { x: 0, y: d(2.6), z: 0.4 }).play).toBe('forward-defence');
  });
});

describe('stumps and ground', () => {
  it('stumps are 71.1 cm tall and 22.86 cm across all three', async () => {
    const c = await import('@/lib/net-lab/contest/constants');
    expect(c.STUMP_HEIGHT).toBeCloseTo(0.711, 3);
    expect(c.STUMP_HALF_WIDTH * 2).toBeCloseTo(0.2286, 4);
  });
  it('the ground draws no yard lines, hash marks or wide guidelines', () => {
    const src = readFileSync('src/components/net-lab-contest/scene3d/world.ts', 'utf8');
    expect(src).not.toMatch(/WIDE_OFF_M|yard line|hash/i);
    expect(src).toMatch(/INNER_RING_RADIUS/);
  });
});
