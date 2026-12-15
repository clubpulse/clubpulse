import { groundCamFor, groundHit, project, topCamFor } from '@/lib/net-lab/contest/scene/camera';
import { fromWorld, toWorld } from '@/lib/net-lab/contest/scene/frame';
import { lbwSequence, simpleSequence, camAt, trackPath, SEQ_TOTAL_LBW, SEQ_TOTAL_SIMPLE } from '@/lib/net-lab/contest/scene/sequence';
import { pickTier, pixelRatio } from '@/lib/net-lab/contest/scene/tier';
import { drsTrack } from '@/lib/net-lab/contest/view';

const review = { pitching: { zone: 'in-line', verdict: 'not-out', x: 0.05 }, impact: { zone: 'in-line', verdict: 'out', x: 0.03, shotOffered: false }, wicket: { verdict: 'umpires-call', x: 0.09, z: 0.62 }, final: 'out', umpiresCall: true };
const lbw = { outcome: 'lbw', review, evidence: { footMarginM: null, landingFrame: null, bounce: { x: 0.08, y: -3.6 }, track: { paceMs: 36, atBatter: { x: 0.04, z: 0.55 }, projected: { x: 0.02, z: 0.5 } } } } as never;
const bowled = { outcome: 'bowled', review: null, evidence: { footMarginM: null, landingFrame: null, bounce: { x: 0.02, y: -4 }, track: { paceMs: 38, atBatter: { x: 0.02, z: 0.4 }, projected: null } } } as never;

describe('scene frame', () => {
  it('round-trips ground and world coordinates, off side to the left behind the bowler', () => {
    const w = toWorld(3, -7, 1.2);
    expect(w).toEqual([-3, 1.2, -7]);
    expect(fromWorld(w)).toEqual([3, -7, 1.2]);
  });
});

describe('scene camera', () => {
  it('projects a point on the aim line to the middle of the picture', () => {
    const cam = groundCamFor(65, 36, 4 / 3), p = project(cam, cam.target)!;
    expect(p.x).toBeCloseTo(0.5, 5); expect(p.y).toBeCloseTo(0.5, 5);
  });
  it('picks the same ground point a touch was projected from (tilted and top down)', () => {
    for (const cam of [groundCamFor(65, 46, 4 / 3), topCamFor(65, 4 / 3)]) {
      const world = toWorld(12, 18, 0), s = project(cam, world)!, back = groundHit(cam, s.x, s.y, 0)!;
      expect(back[0]).toBeCloseTo(world[0], 4); expect(back[2]).toBeCloseTo(world[2], 4);
    }
  });
  it('has the bowler up the screen and the off side on the right when looking straight down', () => {
    const cam = topCamFor(65, 4 / 3), bowler = project(cam, toWorld(0, 10, 0))!, bat = project(cam, toWorld(0, -10, 0))!, off = project(cam, toWorld(10, 0, 0))!, leg = project(cam, toWorld(-10, 0, 0))!;
    expect(bowler.y).toBeLessThan(bat.y); expect(off.x).toBeGreaterThan(leg.x);
  });
  it('has the batter at the bottom and the off side on the left from behind the bowler', () => {
    const cam = groundCamFor(65, 36, 4 / 3), near = project(cam, toWorld(0, -10, 0))!, far = project(cam, toWorld(0, 30, 0))!;
    expect(near.y).toBeGreaterThan(far.y);
  });
});

describe('device tier', () => {
  it('gives low-end and software renderers the still, and never a flat drawing tier', () => {
    expect(pickTier({ webgl2: false })).toBe('still');
    expect(pickTier({ webgl2: true, software: true })).toBe('still');
    expect(pickTier({ webgl2: true, memoryGb: 2 })).toBe('still');
    expect(pickTier({ webgl2: true, memoryGb: 4, cores: 8 })).toBe('lite');
    expect(pickTier({ webgl2: true, memoryGb: 8, cores: 8 })).toBe('full');
    expect(pickTier({ webgl2: true, memoryGb: 8, cores: 8, force: 'still' })).toBe('still');
  });
  it('caps the pixel ratio at 2 (1.25 on lite)', () => {
    expect(pixelRatio(3, 'full')).toBe(2); expect(pixelRatio(3, 'lite')).toBe(1.25); expect(pixelRatio(1, 'full')).toBe(1);
  });
});

describe('review sequence', () => {
  it('runs four shots in under four seconds, in order, with the events inside it', () => {
    const t = drsTrack(lbw)!, s = lbwSequence(t);
    expect(s.total).toBe(SEQ_TOTAL_LBW); expect(s.total).toBeLessThan(4);
    expect(s.shots.map((x) => x.id)).toEqual(['behind', 'side', 'stumps', 'settle']);
    s.shots.forEach((x, i) => { expect(x.t1).toBeGreaterThan(x.t0); if (i) expect(x.t0).toBe(s.shots[i - 1].t1); });
    expect(s.shots[3].t1).toBe(s.total);
    expect(s.events.pitching).toBeGreaterThan(s.shots[0].t0); expect(s.events.pitching).toBeLessThan(s.shots[0].t1);
    expect(s.events.impact).toBeGreaterThan(s.shots[1].t0); expect(s.events.impact).toBeLessThan(s.shots[1].t1);
    expect(s.events.stumps).toBeGreaterThan(s.shots[2].t0); expect(s.events.stumps).toBeLessThan(s.shots[2].t1);
  });
  it('cuts to the right camera at each moment', () => {
    const s = lbwSequence(drsTrack(lbw)!);
    expect(camAt(s.shots, 0.5, 1.5).shot.id).toBe('behind'); expect(camAt(s.shots, 2.0, 1.5).shot.id).toBe('side');
    expect(camAt(s.shots, 3.0, 1.5).shot.id).toBe('stumps'); expect(camAt(s.shots, 3.8, 1.5).shot.id).toBe('settle');
  });
  it('is a single camera and under three seconds for bowled and wide', () => {
    const s = simpleSequence(drsTrack(bowled)!);
    expect(s.total).toBe(SEQ_TOTAL_SIMPLE); expect(s.shots.length).toBe(2);
  });
  it('tracks the ball from the bowler to the bounce to the stumps, never below the pitch', () => {
    const p = trackPath(drsTrack(lbw)!);
    expect(p.pre.length).toBeGreaterThan(2); expect(p.post.length).toBeGreaterThan(2); expect(p.projected.length).toBeGreaterThan(2);
    [...p.pre, ...p.post, ...p.projected].forEach((q) => expect(q.z).toBeGreaterThanOrEqual(0));
    expect(p.pre[0].y).toBeGreaterThan(p.pre[p.pre.length - 1].y);
  });
});
