// Net Lab real-clip replay: overlay geometry, confidence gates, bat path, the three numbers, access. Synthetic data only: no clip is read or stored.
import { L, type Landmark } from '@/lib/analysis/pose-metrics';
import { BALL_GATE, BAT_NOT_CLEAR, NOT_MEASURABLE, ballMarkers } from '@/lib/net-lab/replay/confidence';
import { ballUpTo, containRect, frameAt, pathRuns, smoothPath, stepTime, toCanvas, trailAlpha } from '@/lib/net-lab/replay/geometry';
import { BAT_TO_FOREARM, batLine, batTrail, readBat } from '@/lib/net-lab/replay/bat';
import { frontKnee, headOverBall, impactMeasures, strideLength } from '@/lib/net-lab/replay/measures';
import { replayAccess } from '@/lib/net-lab/replay/access';
import { pitchAt, pitchPath } from '@/lib/net-lab/replay/pitch';
import { hintFromPose } from '@/lib/net-lab/replay/cutout';
import type { BallSample, PoseSample } from '@/lib/net-lab/replay/types';

const W = 1920, H = 1080;
const blank = (): Landmark[] => Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));

/** A side-on batter at (cx, feet y 0.9), 0.5 of the frame tall, front leg bent by `kneeDeg`. All points sure unless hidden. */
function batter(o: { t: number; kneeDeg?: number; stride?: number; vis?: number; bat?: { e: [number, number]; w: [number, number] } } ): PoseSample {
  const lm = blank();
  const v = o.vis ?? 0.95;
  const set = (i: number, x: number, y: number) => { lm[i] = { x, y, visibility: v }; };
  const feetY = 0.9, top = 0.4;
  set(0, 0.5, top);
  set(L.lShoulder, 0.5, 0.5); set(L.rShoulder, 0.51, 0.5);          // side-on: shoulders stacked
  set(L.lHip, 0.5, 0.68); set(L.rHip, 0.51, 0.68);
  const stride = o.stride ?? 0.12;
  // front leg is the left one for a right-hander
  const hipX = 0.5, hipY = 0.68, legLen = 0.22;
  const half = ((o.kneeDeg ?? 160) * Math.PI) / 360;
  const thigh = legLen / 2;
  const kneeX = hipX - Math.sin(Math.PI - half) * 0 + 0;
  set(L.lKnee, hipX + stride / 2, hipY + thigh * Math.cos(Math.PI - half) * 0 + thigh * 0.99);
  void kneeX;
  set(L.lAnkle, 0.5 + stride, feetY);
  set(L.rKnee, 0.5, 0.79); set(L.rAnkle, 0.5, feetY);
  if (o.kneeDeg != null) {
    // place the front knee so the hip-knee-ankle angle is exactly kneeDeg in pixels
    const hip = { x: 0.5 * W, y: hipY * H }, ankle = { x: (0.5 + stride) * W, y: feetY * H };
    const d = Math.hypot(ankle.x - hip.x, ankle.y - hip.y);
    const a = d / 2 / Math.cos(0); void a;
    const ang = (o.kneeDeg * Math.PI) / 180;
    // isosceles triangle: equal thigh and shin s, angle ang at the knee: base d = 2 s sin(ang/2)
    const s = d / (2 * Math.sin(ang / 2));
    const hgt = Math.sqrt(Math.max(0, s * s - (d / 2) ** 2));
    const mx = (hip.x + ankle.x) / 2, my = (hip.y + ankle.y) / 2;
    const nx = -(ankle.y - hip.y) / d, ny = (ankle.x - hip.x) / d;
    const kx = mx + nx * hgt, ky = my + ny * hgt;
    lm[L.lKnee] = { x: kx / W, y: ky / H, visibility: v };
  }
  const b = o.bat ?? { e: [0.52, 0.55], w: [0.56, 0.6] };
  set(L.lElbow, b.e[0], b.e[1]); set(L.rElbow, b.e[0] + 0.005, b.e[1]);
  set(L.lWrist, b.w[0], b.w[1]); set(L.rWrist, b.w[0] + 0.005, b.w[1]);
  return { t: o.t, lm };
}

const ball = (t: number, x: number, y: number, conf = 0.9): BallSample => ({ t, x, y, conf });

describe('geometry', () => {
  it('letterboxes a wide video in a tall canvas and a tall one in a wide canvas', () => {
    expect(containRect(1920, 1080, 400, 800)).toEqual({ x: 0, y: (800 - 225) / 2, w: 400, h: 225 });
    const r = containRect(1080, 1920, 1000, 500);
    expect(r.h).toBeCloseTo(500); expect(r.w).toBeCloseTo(281.25); expect(r.x).toBeCloseTo((1000 - 281.25) / 2); expect(r.y).toBeCloseTo(0);
  });
  it('maps a picture point into the letterboxed rect, so overlays sit on the video and never on the bars', () => {
    const r = containRect(1920, 1080, 400, 800);
    expect(toCanvas({ x: 0, y: 0 }, r)).toEqual({ x: 0, y: r.y });
    expect(toCanvas({ x: 1, y: 1 }, r)).toEqual({ x: 400, y: r.y + r.h });
  });
  it('degenerate sizes do not produce NaN', () => {
    const r = containRect(0, 0, 300, 200);
    expect(r).toEqual({ x: 0, y: 0, w: 300, h: 200 });
  });
  it('steps exactly one frame, lands mid-frame and never leaves the clip', () => {
    const fps = 60, dur = 2;
    const t1 = stepTime(0.5, 1, fps, dur);
    expect(frameAt(t1, fps)).toBe(frameAt(0.5, fps) + 1);
    expect(t1 * fps - Math.floor(t1 * fps)).toBeCloseTo(0.5);
    expect(frameAt(stepTime(0.5, -1, fps, dur), fps)).toBe(frameAt(0.5, fps) - 1);
    expect(stepTime(0, -1, fps, dur)).toBeCloseTo(0.5 / fps);
    expect(stepTime(dur, 1, fps, dur)).toBeLessThan(dur);
  });
  it('a smoothed path passes through every sample and has more points than the input', () => {
    const pts = [{ x: 0, y: 0 }, { x: 0.2, y: 0.3 }, { x: 0.4, y: 0.35 }, { x: 0.7, y: 0.9 }];
    const out = smoothPath(pts, 6);
    expect(out.length).toBeGreaterThan(pts.length);
    for (const p of pts) expect(out.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-9)).toBe(true);
    for (const q of out) { expect(Number.isFinite(q.x)).toBe(true); expect(Number.isFinite(q.y)).toBe(true); }
  });
  it('splits a path into solid and dotted runs by confidence and by gaps, with no break in the line', () => {
    const s = [ball(0, 0.1, 0.1), ball(0.03, 0.2, 0.2), ball(0.06, 0.3, 0.3, 0.2), ball(0.09, 0.4, 0.4, 0.2), ball(0.12, 0.5, 0.5), ball(0.15, 0.55, 0.55), ball(0.5, 0.6, 0.6)];
    const runs = pathRuns(s, BALL_GATE, 0.12);
    expect(runs.map((r) => r.style)).toEqual(['solid', 'dotted', 'solid', 'dotted']);
    for (let i = 1; i < runs.length; i++) expect(runs[i].points[0]).toEqual(runs[i - 1].points[runs[i - 1].points.length - 1]);
  });
  it('an all-unsure path is only ever dotted', () => {
    const s = [ball(0, 0.1, 0.1, 0.3), ball(0.03, 0.2, 0.2, 0.4), ball(0.06, 0.3, 0.3, 0.45)];
    expect(pathRuns(s, BALL_GATE, 0.12).every((r) => r.style === 'dotted')).toBe(true);
  });
  it('grows the ball line with the clip and interpolates to the current time', () => {
    const s = [ball(0, 0, 0), ball(0.1, 0.1, 0.1), ball(0.2, 0.2, 0.2)];
    const up = ballUpTo(s, 0.15);
    expect(up).toHaveLength(3);
    expect(up[2].x).toBeCloseTo(0.15);
    expect(ballUpTo(s, -1)).toHaveLength(0);
  });
  it('fades the trail from 1 to 0', () => {
    expect(trailAlpha(0, 0.3)).toBe(1);
    expect(trailAlpha(0.3, 0.3)).toBe(0);
    expect(trailAlpha(0.15, 0.3)).toBeGreaterThan(0);
    expect(trailAlpha(0.15, 0.3)).toBeLessThan(1);
    expect(trailAlpha(0.5, 0.3)).toBe(0);
  });
});

describe('ball markers', () => {
  const track = [ball(0.0, 0.5, 0.2), ball(0.2, 0.5, 0.4), ball(0.4, 0.5, 0.7, 0.3), ball(0.6, 0.5, 0.8)];
  it('places release, bounce and impact on the nearest detections', () => {
    const m = ballMarkers(track, { releaseT: 0, bounceT: 0.2, impactT: 0.6 });
    expect(m.map((k) => k.kind)).toEqual(['release', 'bounce', 'impact']);
    expect(m.every((k) => k.sure)).toBe(true);
  });
  it('draws a marker hollow when its ball position is unsure, and drops it when there is none near', () => {
    const m = ballMarkers(track, { releaseT: null, bounceT: 0.4, impactT: 5 });
    expect(m).toHaveLength(1);
    expect(m[0].kind).toBe('bounce');
    expect(m[0].sure).toBe(false);
  });
  it('has no markers without a track', () => {
    expect(ballMarkers([], { releaseT: 0, bounceT: 0.1, impactT: 0.2 })).toEqual([]);
  });
});

describe('bat path', () => {
  it('carries the forearm axis past the wrists by three forearms, in pixels not in the 0 to 1 picture', () => {
    const p = batter({ t: 0, bat: { e: [0.5, 0.5], w: [0.6, 0.5] } });
    const line = batLine(p.lm, W, H)!;
    const fore = Math.hypot((0.6 - 0.5) * W, 0);
    expect(line.hands.x).toBeCloseTo(0.6025, 3);
    expect((line.tip.x - line.hands.x) * W).toBeCloseTo(fore * BAT_TO_FOREARM, 0);
    expect(line.tip.y).toBeCloseTo(line.hands.y, 3);
  });
  it('gives no bat when a forearm point is not sure, or the forearm has collapsed', () => {
    const hidden = batter({ t: 0 });
    hidden.lm[L.rWrist].visibility = 0.3;
    expect(batLine(hidden.lm, W, H)).toBeNull();
    const folded = batter({ t: 0, bat: { e: [0.5, 0.5], w: [0.5, 0.505] } });
    expect(batLine(folded.lm, W, H)).toBeNull();
  });
  it('shows the face end only when every forearm point is very sure', () => {
    expect(batLine(batter({ t: 0, vis: 0.95 }).lm, W, H)!.faceEnd).toBe(true);
    expect(batLine(batter({ t: 0, vis: 0.7 }).lm, W, H)!.faceEnd).toBe(false);
  });
  it('says the bat is not clear when too few readable moments sit around impact', () => {
    const pose = [0.5, 0.55, 0.6, 0.65].map((t) => batter({ t, vis: 0.3 }));
    const r = readBat(pose, 0.6, W, H);
    expect(r).toEqual({ ok: false, why: BAT_NOT_CLEAR });
  });
  it('reads the bat when enough moments are sure, and the trail fades and ends at the clip time', () => {
    const pose = Array.from({ length: 10 }, (_, i) => batter({ t: 0.4 + i * 0.04, bat: { e: [0.5, 0.5], w: [0.55 + i * 0.01, 0.55] } }));
    const r = readBat(pose, 0.6, W, H);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const trail = batTrail(r.lines, 0.6);
    expect(trail.length).toBeGreaterThan(2);
    expect(trail.every((p) => p.alpha >= 0 && p.alpha <= 1)).toBe(true);
    expect(trail[trail.length - 1].alpha).toBeGreaterThan(trail[0].alpha);
    expect(batTrail(r.lines, 0.3)).toEqual([]);
  });
});

describe('the three numbers at impact', () => {
  const side = { view: 'side' as const, confident: true };
  const pose = Array.from({ length: 12 }, (_, i) => batter({ t: i * 0.05, kneeDeg: 150, stride: 0.1 + i * 0.01 }));
  const impactT = 0.55;
  const b = [ball(impactT, 0.5, 0.78)];

  it('reads the front knee angle from the front leg for a right-hander', () => {
    const m = frontKnee(pose, impactT, 'RHB', side, W, H);
    expect(m.ok).toBe(true);
    if (m.ok) expect(m.value).toBe('150 deg');
  });
  it('uses the other leg for a left-hander, and refuses when that leg is hidden', () => {
    expect(frontKnee(pose, impactT, 'LHB', side, W, H).ok).toBe(true);
    const hidden = pose.map((p) => ({ ...p, lm: p.lm.map((l, i) => (i === L.rKnee ? { ...l, visibility: 0.2 } : l)) }));
    expect(frontKnee(hidden, impactT, 'LHB', side, W, H).ok).toBe(false);
    expect(frontKnee(hidden, impactT, 'RHB', side, W, H).ok).toBe(true);
  });
  it('refuses all three from a front or behind view, with the plain line', () => {
    for (const m of impactMeasures({ pose, ball: b, impactT, view: { view: 'front', confident: true }, hand: 'RHB', w: W, h: H })) {
      expect(m.ok).toBe(false);
      expect(m.value).toBe(NOT_MEASURABLE);
    }
  });
  it('refuses when the view is not confident or there is no impact', () => {
    expect(frontKnee(pose, impactT, 'RHB', { view: 'side', confident: false }, W, H).ok).toBe(false);
    expect(frontKnee(pose, null, 'RHB', side, W, H).ok).toBe(false);
    expect(frontKnee(pose, impactT, 'RHB', null, W, H).ok).toBe(false);
  });
  it('refuses when the knee is not sure', () => {
    const weak = pose.map((p) => ({ ...p, lm: p.lm.map((l, i) => (i === L.lKnee ? { ...l, visibility: 0.4 } : l)) }));
    expect(frontKnee(weak, impactT, 'RHB', side, W, H).ok).toBe(false);
  });
  it('says yes when the head is over the ball and no when it is well ahead, with the offset as a share of height', () => {
    const over = headOverBall(pose, [ball(impactT, 0.5, 0.78)], impactT, side, W, H);
    expect(over.ok && over.yes).toBe(true);
    const ahead = headOverBall(pose, [ball(impactT, 0.3, 0.78)], impactT, side, W, H);
    expect(ahead.ok && ahead.yes).toBe(false);
    if (ahead.ok) expect(ahead.detail).toMatch(/% of your height (ahead of|behind) the ball/);
  });
  it('refuses head over the ball when the ball position is unsure or not at impact', () => {
    expect(headOverBall(pose, [ball(impactT, 0.5, 0.78, 0.3)], impactT, side, W, H).ok).toBe(false);
    expect(headOverBall(pose, [ball(impactT + 0.5, 0.5, 0.78)], impactT, side, W, H).ok).toBe(false);
    expect(headOverBall(pose, [], impactT, side, W, H).ok).toBe(false);
  });
  it('gives the stride against body height, and refuses with too few sure frames', () => {
    const m = strideLength(pose, impactT, side, W, H);
    expect(m.ok).toBe(true);
    if (m.ok) { expect(m.value).toMatch(/^\d\.\d\d x height$/); }
    expect(strideLength(pose.slice(0, 2), 0.1, side, W, H).ok).toBe(false);
  });
});

describe('who may open a ball clip', () => {
  const base = { viewerId: 'a', ownerId: 'a', coachLinked: false, ownerJunior: false, coachAccess: null, ownerLocked: false } as const;
  it('the owner may', () => expect(replayAccess(base)).toEqual({ ok: true, as: 'owner' }));
  it('a linked coach may; anyone else gets a plain not found', () => {
    expect(replayAccess({ ...base, viewerId: 'c', coachLinked: true, coachAccess: 'full' })).toEqual({ ok: true, as: 'coach' });
    expect(replayAccess({ ...base, viewerId: 'x' })).toMatchObject({ ok: false, status: 404 });
  });
  it('a coach without a valid DBS check cannot open a junior\'s clip', () => {
    expect(replayAccess({ ...base, viewerId: 'c', coachLinked: true, ownerJunior: true, coachAccess: 'limited' })).toMatchObject({ ok: false, status: 403 });
    expect(replayAccess({ ...base, viewerId: 'c', coachLinked: true, ownerJunior: true, coachAccess: 'full' })).toEqual({ ok: true, as: 'coach' });
  });
  it('a locked owner (no junior consent) blocks everyone, the owner included', () => {
    expect(replayAccess({ ...base, ownerLocked: true })).toMatchObject({ ok: false, status: 403 });
    expect(replayAccess({ ...base, viewerId: 'c', coachLinked: true, coachAccess: 'full', ownerLocked: true })).toMatchObject({ ok: false, status: 403 });
  });
});

describe('the pitch panel path', () => {
  const tracked = [0, 0.1, 0.2, 0.3, 0.4, 0.5].map((t, i) => ball(t, 0.5 + i * 0.01, 0.2 + i * 0.12));
  it('uses the tracker\'s own metre path as given', () => {
    const world = [{ t: 0, x: 0, y: 2, z: 0 }, { t: 0.2, x: 0, y: 0, z: 14 }, { t: 0.4, x: 0, y: 0.6, z: 20 }];
    expect(pitchPath(world, tracked, { releaseT: 0, bounceT: 0.2, impactT: 0.5 }, 'bowler')).toEqual({ samples: world, estimated: false });
  });
  it('falls back to an estimate and always marks it estimated', () => {
    const p = pitchPath(null, tracked, { releaseT: 0, bounceT: 0.3, impactT: 0.5 }, 'bowler')!;
    expect(p.estimated).toBe(true);
    expect(p.samples[0].z).toBeCloseTo(0);
    expect(p.samples[p.samples.length - 1].z).toBeCloseTo(20.12);
    expect(p.samples.every((s) => s.y >= 0)).toBe(true);
  });
  it('runs the other way for the batter end camera, and has no path without a track', () => {
    const p = pitchPath(null, tracked, { releaseT: 0, bounceT: 0.3, impactT: 0.5 }, 'batter')!;
    expect(p.samples[0].z).toBeCloseTo(20.12);
    expect(pitchPath(null, [], { releaseT: 0, bounceT: null, impactT: null }, 'bowler')).toBeNull();
  });
  it('follows the clip time and is empty outside the path', () => {
    const p = pitchPath(null, tracked, { releaseT: 0, bounceT: 0.3, impactT: 0.5 }, 'bowler')!;
    expect(pitchAt(p, 0.25)).not.toBeNull();
    expect(pitchAt(p, 5)).toBeNull();
  });
});

describe('phase 2 seam', () => {
  it('builds a segmenter hint from a readable pose and none from an unreadable one', () => {
    expect(hintFromPose(batter({ t: 0 }))).not.toBeNull();
    expect(hintFromPose(batter({ t: 0, vis: 0.1 }))).toBeNull();
    expect(hintFromPose(null)).toBeNull();
  });
});

import { findImpact, samplesFromTrack, eventsFromTrack, PREDICTED_CONF } from '@/lib/net-lab/replay/events';
import { cacheKey, memoryKV, readCached, writeCached } from '@/lib/net-lab/replay/cache';
import { REPLAY_VERSION, type ReplayAnalysis } from '@/lib/net-lab/replay/types';
import type { TrackResult } from '@/lib/analysis/ball-track';
import type { BatLine } from '@/lib/net-lab/replay/bat';

describe('ball track to samples and events', () => {
  const track = (): TrackResult => ({
    frames_processed: 8, fps: 30, resolution: { w: 1000, h: 500 },
    ball_positions: [
      { frame: 2, x: 100, y: 50, radius: 4, confidence: 0.9 },
      { frame: 3, x: 200, y: 100, radius: 4, confidence: 0.8 },
      { frame: 5, x: 400, y: 250, radius: 4, confidence: 0.7 },
    ],
    trajectory: [{ x: 100, y: 50 }, { x: 200, y: 100 }, { x: 300, y: 175 }, { x: 400, y: 250 }],
    bounce_frame: 4, bounce_point: { x: 300, y: 175 }, speed_kph: null, swing_px: 0, pitch_map: null, calibration: null,
  });
  it('turns positions into the 0 to 1 picture and marks frames it only predicted as unsure', () => {
    const s = samplesFromTrack(track());
    expect(s).toHaveLength(4);
    expect(s[0]).toMatchObject({ x: 0.1, y: 0.1, conf: 0.9 });
    expect(s[2].conf).toBe(PREDICTED_CONF);
    expect(s[2].conf).toBeLessThan(BALL_GATE);
    expect(s[0].t).toBeCloseTo(2.5 / 30);
  });
  it('takes release from the first sighting and bounce from the tracker, and leaves impact for the bat reading', () => {
    const r = track();
    const ev = eventsFromTrack(r, samplesFromTrack(r));
    expect(ev.releaseT).toBeCloseTo(2.5 / 30);
    expect(ev.bounceT).toBeCloseTo(4.5 / 30);
    expect(ev.impactT).toBeNull();
  });
  it('has nothing from a track with no sightings', () => {
    expect(samplesFromTrack({ ...track(), ball_positions: [], trajectory: [] })).toEqual([]);
  });
});

describe('impact', () => {
  const line = (t: number, tx: number, ty: number): BatLine => ({ hands: { x: tx - 0.05, y: ty - 0.05 }, tip: { x: tx, y: ty }, conf: 0.9, faceEnd: true, t });
  /** A ball coming down the picture, then turning sharply at t=0.5 where the bat is. */
  const hit = Array.from({ length: 14 }, (_, i) => {
    const t = i * 0.05;
    return i <= 10 ? ball(t, 0.5, 0.2 + i * 0.05) : ball(t, 0.5 + (i - 10) * 0.08, 0.7 - (i - 10) * 0.05);
  });
  const bat = hit.map((s) => line(s.t, 0.5, 0.7));
  it('finds the moment the ball meets the bat and turns', () => {
    const t = findImpact(hit, bat, 0.2, 16 / 9);
    expect(t).not.toBeNull();
    expect(Math.abs((t as number) - 0.5)).toBeLessThan(0.11);
  });
  it('finds none when the ball goes straight through, so a leave is not marked as a shot', () => {
    const straight = Array.from({ length: 14 }, (_, i) => ball(i * 0.05, 0.5, 0.2 + i * 0.05));
    expect(findImpact(straight, bat, 0.2, 16 / 9)).toBeNull();
  });
  it('finds none when the ball turns far from the bat, or there is no bat', () => {
    expect(findImpact(hit, bat.map((l) => line(l.t, 0.1, 0.1)), 0.2, 16 / 9)).toBeNull();
    expect(findImpact(hit, [], 0.2, 16 / 9)).toBeNull();
  });
});

describe('the per-ball cache', () => {
  const analysis = (v = REPLAY_VERSION): ReplayAnalysis => ({ version: v, fps: 30, duration: 3, width: 1920, height: 1080, ball: [], events: { releaseT: null, bounceT: null, impactT: null }, pose: [], view: null, source: 'device', world: null });
  it('returns what was written for the same ball, and nothing for another ball', async () => {
    const kv = memoryKV();
    await writeCached(kv, 'b1', analysis());
    expect(await readCached(kv, 'b1')).toEqual(analysis());
    expect(await readCached(kv, 'b2')).toBeNull();
  });
  it('drops an entry from an older reading version', async () => {
    const kv = memoryKV();
    await kv.set(cacheKey('b1'), analysis(REPLAY_VERSION - 1));
    expect(await readCached(kv, 'b1')).toBeNull();
    expect(await kv.get(cacheKey('b1'))).toBeUndefined();
  });
  it('never throws when the store fails', async () => {
    const broken = { get: async () => { throw new Error('x'); }, set: async () => { throw new Error('x'); }, delete: async () => { throw new Error('x'); } };
    await expect(readCached(broken, 'b1')).resolves.toBeNull();
    await expect(writeCached(broken, 'b1', analysis())).resolves.toBeUndefined();
  });
});

import { ballLine, lineUpTo, poseAt } from '@/lib/net-lab/replay/geometry';

describe('the drawn ball line', () => {
  const s = [ball(0, 0.1, 0.1), ball(0.1, 0.2, 0.25), ball(0.2, 0.3, 0.3, 0.2), ball(0.3, 0.4, 0.45), ball(0.4, 0.5, 0.7)];
  it('is built once with a style per span', () => {
    const l = ballLine(s, BALL_GATE, 0.12)!;
    expect(l.spans).toEqual(['solid', 'dotted', 'dotted', 'solid']);
    expect(l.points.length).toBe((s.length - 1) * l.per + 1);
  });
  it('is drawn only up to the clip time and ends at the ball', () => {
    const l = ballLine(s, BALL_GATE, 0.12)!;
    expect(lineUpTo(l, -1)).toEqual([]);
    const half = lineUpTo(l, 0.05);
    expect(half).toHaveLength(1);
    expect(half[0].style).toBe('solid');
    const end = half[0].points[half[0].points.length - 1];
    expect(end.x).toBeGreaterThan(0.1); expect(end.x).toBeLessThanOrEqual(0.2 + 1e-9);
    const all = lineUpTo(l, 9);
    expect(all.map((r) => r.style)).toEqual(['solid', 'dotted', 'solid']);
    const last = all[all.length - 1].points;
    expect(last[last.length - 1]).toEqual({ x: 0.5, y: 0.7 });
  });
  it('has no line for fewer than two detections', () => {
    expect(ballLine([ball(0, 0, 0)], BALL_GATE, 0.12)).toBeNull();
  });
});

describe('the body between readings', () => {
  const a = batter({ t: 0 }), b = batter({ t: 0.05, stride: 0.2 });
  it('moves joints in a straight line between two readings, and is as unsure as the less sure one', () => {
    b.lm[L.lAnkle].visibility = 0.3;
    const mid = poseAt([a, b], 0.025)!;
    expect(mid[L.lAnkle].x).toBeCloseTo((a.lm[L.lAnkle].x + b.lm[L.lAnkle].x) / 2);
    expect(mid[L.lAnkle].visibility).toBe(0.3);
  });
  it('gives nothing outside the readings or across a long gap', () => {
    expect(poseAt([a, b], 5)).toBeNull();
    expect(poseAt([a, { ...b, t: 0.5 }], 0.25)).toBeNull();
  });
});
