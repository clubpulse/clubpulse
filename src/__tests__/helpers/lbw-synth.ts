// A synthetic delivery generator for the LBW advice: a ball flying under gravity, drag and a little swing, bouncing on a pitch
// whose surface, grass, moisture and wear change how it comes off, then flying on to the pad and, in the truth, past it to the stumps.
// No real footage. The estimator in src/lib/lbw does not see anything here but the noisy ball points and the pad's position.
import type { BallTrack, BowlerClass, GrassCover, Moisture, PitchMeta, Surface, Vec3, Wear } from '../../lib/lbw/types';
import { BALL_RADIUS, DRAG_C, HIT_HALF_WIDTH, HIT_TOP, PITCH_LENGTH, flyTo, stepBall, type State } from '../../lib/lbw/physics';
import { rng } from './bowler-synth';

export type PitchTruth = {
  meta: PitchMeta;
  /** This pitch's own offsets from the average of its type: what a match profile can learn and a pitch-type prior cannot. */
  eOff: number;
  rzOff: number;
  paceKickBias: number;
  spinDir: 1 | -1;
  eMean: number;
  eSd: number;
  rzMean: number;
  seamSd: number;
  spinSd: number;
};

export type LbwTruth = {
  e: number;
  rz: number;
  k: number;
  paceLoss: number;
  bowlerClass: BowlerClass;
  bounce: { x: number; z: number; t: number };
  toPad: number;
  padToStumps: number;
  xs: number;
  ys: number;
  hit: boolean;
  fps: number;
  postFrames: number;
  preFrames: number;
  pitch: PitchMeta;
  speed: number;
};

export type LbwClip = { track: BallTrack; impactZ: number; fps: number; legSide: 1 | -1 };
export type LbwDelivery = { clip: LbwClip; truth: LbwTruth };

type Options = { noise?: number; fps?: number; bucket?: 'short' | 'medium' | 'long'; bowlerClass?: BowlerClass; dropouts?: boolean };

const pick = <T,>(r: () => number, items: [T, number][]): T => {
  let x = r() * items.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of items) { x -= w; if (x <= 0) return v; }
  return items[items.length - 1][0];
};

export function makePitch(seed: number): PitchTruth {
  const R = rng(seed * 7919 + 13);
  const surface = pick<Surface>(R.next, [['turf', 0.5], ['matting', 0.25], ['artificial', 0.25]]);
  const grassCover = surface === 'turf' ? pick<GrassCover>(R.next, [['none', 0.2], ['light', 0.4], ['full', 0.4]]) : 'none';
  const moisture = pick<Moisture>(R.next, [['dry', 0.3], ['normal', 0.5], ['damp', 0.2]]);
  const wear = pick<Wear>(R.next, [['new', 0.3], ['used', 0.45], ['worn', 0.25]]);
  const grass = { none: 0, light: 0.5, full: 1 }[grassCover];
  const damp = { dry: -1, normal: 0, damp: 1 }[moisture];
  const worn = { new: -1, used: 0, worn: 1 }[wear];
  let eMean = { turf: 0.62, matting: 0.55, artificial: 0.68 }[surface];
  let eSd = { turf: 0.07, matting: 0.04, artificial: 0.03 }[surface];
  let rzMean = { turf: 0.78, matting: 0.82, artificial: 0.8 }[surface];
  let seamSd = { turf: 0.02, matting: 0.008, artificial: 0.004 }[surface];
  let spinSd = { turf: 0.1, matting: 0.04, artificial: 0.06 }[surface];
  eMean += -0.02 * grass - 0.025 * Math.max(0, damp) - 0.025 * Math.max(0, worn);
  eSd *= 1 + 0.5 * Math.max(0, worn) + 0.2 * Math.max(0, damp);
  rzMean += -0.03 * Math.max(0, damp) + 0.01 * (damp < 0 ? 1 : 0);
  seamSd *= (1 + 0.6 * grass) * (1 + 0.5 * Math.max(0, damp));
  spinSd *= (1 + 0.6 * Math.max(0, worn)) * (damp < 0 ? 1.3 : 1);
  return {
    meta: { surface, grassCover, moisture, wear, groundId: R.next() < 0.5 ? `g${Math.floor(R.next() * 6)}` : null },
    eOff: R.gauss() * 0.03,
    rzOff: R.gauss() * 0.015,
    paceKickBias: R.gauss() * 0.5 * seamSd,
    spinDir: R.next() < 0.5 ? 1 : -1,
    eMean, eSd, rzMean, seamSd, spinSd,
  };
}

type Traj = { t: number; p: Vec3 }[];
type Sim = { bounceP: Vec3; bounceT: number; padP: Vec3; padT: number; xs: number; ys: number; traj: Traj; vPre: Vec3 };

const DT = 0.001;

/** One delivery's flight: release, bounce, pad (the ball is recorded up to it), then on, as if the pad were not there, to the stumps. */
function simulate(p0: Vec3, v0: Vec3, e: number, rz: number, k: number, c: number, swing: number, zPad: number): Sim | null {
  const traj: Traj = [{ t: 0, p: p0 }];
  let s: State = { p: p0, v: v0 };
  let t = 0;
  let bounced = false;
  let bounceP: Vec3 = [0, 0, 0];
  let bounceT = 0;
  let vPre: Vec3 = [0, 0, 0];
  for (let i = 0; i < 4000; i++) {
    const n = stepBall(s, DT, c, swing);
    if (!bounced && n.p[1] <= BALL_RADIUS && n.v[1] < 0) {
      const f = (s.p[1] - BALL_RADIUS) / Math.max(1e-9, s.p[1] - n.p[1]);
      const lerp = (a: Vec3, b: Vec3): Vec3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
      bounceP = lerp(s.p, n.p);
      vPre = lerp(s.v, n.v);
      bounceT = t + DT * f;
      traj.push({ t: bounceT, p: bounceP });
      s = { p: bounceP, v: [rz * vPre[0] + k * vPre[2], -e * vPre[1], rz * vPre[2]] };
      t = bounceT;
      bounced = true;
      continue;
    }
    t += DT;
    if (bounced && n.p[2] >= zPad && s.p[2] < zPad) {
      const f = (zPad - s.p[2]) / Math.max(1e-9, n.p[2] - s.p[2]);
      const padP: Vec3 = [s.p[0] + (n.p[0] - s.p[0]) * f, s.p[1] + (n.p[1] - s.p[1]) * f, zPad];
      const padT = t - DT + DT * f;
      traj.push({ t: padT, p: padP });
      // On to the stumps with nothing in the way.
      const end = flyTo(padP, [s.v[0] + (n.v[0] - s.v[0]) * f, s.v[1] + (n.v[1] - s.v[1]) * f, s.v[2] + (n.v[2] - s.v[2]) * f], PITCH_LENGTH, c, swing, { dt: 0.002, stopAtGround: true });
      if (end.hitGround) return null;
      return { bounceP, bounceT, padP, padT, xs: end.p[0], ys: end.p[1], traj, vPre };
    }
    traj.push({ t, p: n.p });
    s = n;
    if (n.p[1] < -1 || n.p[2] > PITCH_LENGTH + 1) return null;
  }
  return null;
}

function at(traj: Traj, t: number): Vec3 {
  let lo = 0;
  let hi = traj.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (traj[m].t <= t) lo = m; else hi = m; }
  const a = traj[lo];
  const b = traj[hi];
  const f = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
  return [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f, a.p[2] + (b.p[2] - a.p[2]) * f];
}

const BUCKETS: Record<string, [number, number]> = { short: [0.5, 1.5], medium: [1.5, 4], long: [4, 9] };

/** One delivery on this pitch. Returns null only if no physically sensible delivery could be found (the caller asks again with another seed). */
export function makeDelivery(pitch: PitchTruth, seed: number, o: Options = {}): LbwDelivery {
  for (let attempt = 0; attempt < 60; attempt++) {
    const d = tryDelivery(pitch, seed * 131 + attempt, o);
    if (d) return d;
  }
  throw new Error('no delivery found for seed ' + seed);
}

function tryDelivery(pitch: PitchTruth, seed: number, o: Options): LbwDelivery | null {
  const R = rng(seed);
  const cls: BowlerClass = o.bowlerClass ?? (R.next() < 0.7 ? 'pace' : 'spin');
  const speed = cls === 'pace' ? 22 + R.next() * 16 : 12 + R.next() * 9;
  const fps = o.fps ?? pick(R.next, [[60, 0.3], [120, 0.4], [240, 0.3]]);
  const bucket = o.bucket ?? pick<'short' | 'medium' | 'long'>(R.next, [['short', 0.3], ['medium', 0.4], ['long', 0.3]]);
  const [g0, g1] = BUCKETS[bucket];
  const toPad = g0 + R.next() * (g1 - g0);
  const padToStumps = 0.4 + R.next() * 2.4;
  const zPad = PITCH_LENGTH - padToStumps;
  const zBounce = zPad - toPad;
  const e = Math.min(0.95, Math.max(0.3, pitch.eMean + pitch.eOff + R.gauss() * pitch.eSd * (cls === 'spin' ? 1.1 : 1)));
  const rz = Math.min(0.95, Math.max(0.6, pitch.rzMean + pitch.rzOff + R.gauss() * 0.02));
  const k = cls === 'pace'
    ? pitch.paceKickBias + R.gauss() * pitch.seamSd
    : pitch.spinDir * Math.abs(R.gauss()) * pitch.spinSd + R.gauss() * pitch.spinSd * 0.3;
  const c = DRAG_C * (0.75 + R.next() * 0.55);
  const swing = cls === 'pace' ? R.gauss() * 0.4 : R.gauss() * 0.15;
  const x0 = R.gauss() * 0.25;
  const y0 = cls === 'pace' ? 2.1 + R.gauss() * 0.12 : 1.85 + R.gauss() * 0.12;
  const z0 = 1;
  const xTarget = R.gauss() * 0.28;
  // Solve the vertical launch so the ball bounces at zBounce, then the sideways launch so it reaches xTarget at the stumps.
  const bounceZAt = (vy0: number, vx0: number) => {
    const f = flyTo([x0, y0, z0], [vx0, vy0, speed], 1e9, c, swing, { stopAtGround: true });
    return f.hitGround ? f.p[2] : 1e9;
  };
  let lo = -9;
  let hi = 9;
  for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; if (bounceZAt(m, 0) < zBounce) lo = m; else hi = m; }
  const vy0 = (lo + hi) / 2;
  if (bounceZAt(vy0, 0) > 1e8) return null;
  let vx0 = (xTarget - x0) / (PITCH_LENGTH / speed);
  let sim: Sim | null = null;
  for (let i = 0; i < 4; i++) {
    sim = simulate([x0, y0, z0], [vx0, vy0, speed], e, rz, k, c, swing, zPad);
    if (!sim) return null;
    vx0 += (xTarget - sim.xs) / (PITCH_LENGTH / speed) * 1.0;
  }
  sim = simulate([x0, y0, z0], [vx0, vy0, speed], e, rz, k, c, swing, zPad);
  if (!sim) return null;
  if (sim.padP[1] < 0.12 || sim.padP[1] > 1.15 || sim.ys < 0.05 || Math.abs(sim.bounceP[2] - zBounce) > 0.05) return null;
  // The tracker: frames at a random phase, from where it picked the ball up to the last frame before the pad.
  const noise = o.noise ?? 1;
  const sigma = { lat: 0.025 * noise, h: 0.025 * noise, depth: 0.08 * noise };
  const late = R.next() < 0.1;
  const zStart = late ? Math.max(z0 + 0.5, sim.bounceP[2] - (0.5 + R.next() * 1.5)) : z0 + 1 + R.next() * Math.max(0.1, zBounce - z0 - 4);
  const tStart = (() => { let t = 0; while (at(sim!.traj, t)[2] < zStart && t < sim!.padT) t += 0.002; return t; })();
  const times: number[] = [];
  const phase = R.next() / fps;
  for (let i = Math.ceil((tStart - phase) * fps); ; i++) {
    const t = phase + i / fps;
    if (t >= sim.padT - 1e-6) break;
    if (t >= tStart) times.push(t);
  }
  let points: (Vec3 | null)[] = times.map((t) => {
    const p = at(sim!.traj, t);
    return [p[0] + R.gauss() * sigma.lat, p[1] + R.gauss() * sigma.h, p[2] + R.gauss() * sigma.depth] as Vec3;
  });
  const preFrames = times.filter((t) => t < sim!.bounceT).length;
  const postFrames = times.length - preFrames;
  if (o.dropouts !== false) {
    points = points.map((p) => (R.next() < 0.02 ? null : p));
    if (R.next() < 0.06 && points.length > 8) {
      const at0 = 2 + Math.floor(R.next() * (points.length - 8));
      const len = 3 + Math.floor(R.next() * 4);
      for (let i = at0; i < Math.min(points.length, at0 + len); i++) points[i] = null;
    }
    if (R.next() < 0.04) for (let i = Math.max(0, points.length - 3 - Math.floor(R.next() * 3)); i < points.length; i++) points[i] = null;
  }
  const hit = Math.abs(sim.xs) <= HIT_HALF_WIDTH && sim.ys <= HIT_TOP;
  return {
    clip: { track: { t: times, points, sigma }, impactZ: zPad + R.gauss() * 0.03, fps, legSide: 1 },
    truth: {
      e, rz, k, paceLoss: 1 - rz, bowlerClass: cls,
      bounce: { x: sim.bounceP[0], z: sim.bounceP[2], t: sim.bounceT },
      toPad: zPad - sim.bounceP[2], padToStumps, xs: sim.xs, ys: sim.ys, hit, fps, postFrames, preFrames, pitch: pitch.meta, speed,
    },
  };
}

/** A match: one pitch, and a run of deliveries on it in order. */
export function makeMatch(seed: number, deliveries = 20, o: Options = {}): { pitch: PitchTruth; deliveries: LbwDelivery[] } {
  const pitch = makePitch(seed);
  return { pitch, deliveries: Array.from({ length: deliveries }, (_, i) => makeDelivery(pitch, seed * 1000 + i + 1, o)) };
}
