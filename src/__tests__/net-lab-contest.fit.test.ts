import { captureAdvice, detectCaptureFps, fitDelivery, fitShotExit, type Detection } from '@/lib/net-lab/contest/fit';
import { flyOverGrass, velocityFrom, type Flight, type V3 } from '@/lib/net-lab/contest/physics';
import { STUMPS_Y_BATTER } from '@/lib/net-lab/contest/constants';

// A seeded random source so the error figures below are the same on every run
function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return () => { const u = Math.max(next(), 1e-9), v = next(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
}

const at = (f: Flight, t: number): V3 => {
  const pts = f.points;
  let i = 0;
  while (i < pts.length - 1 && pts[i + 1].t < t) i++;
  const a = pts[i], b = pts[Math.min(i + 1, pts.length - 1)];
  const k = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
};
const velAt = (f: Flight, t: number): V3 => { const a = at(f, t - 0.0025), b = at(f, t + 0.0025); return { x: (b.x - a.x) / 0.005, y: (b.y - a.y) / 0.005, z: (b.z - a.z) / 0.005 }; };

/** Detections of a flight, one per frame, with Gaussian position noise and, optionally, a streak velocity per frame. */
function film(f: Flight, fps: number, from: number, to: number, seed: number, opts: { pos?: number; streak?: number | null } = {}): Detection[] {
  const noise = rng(seed), sp = opts.pos ?? 0.08;
  const out: Detection[] = [];
  const phase = 0.003 + ((seed % 7) / 7) / fps;
  for (let t = from + phase; t <= to; t += 1 / fps) {
    const p = at(f, t);
    const d: Detection = { t, p: { x: p.x + sp * noise(), y: p.y + sp * noise(), z: p.z + sp * noise() } };
    if (opts.streak != null) { const v = velAt(f, t), s = opts.streak; d.streak = { x: v.x + s * noise(), y: v.y + s * noise(), z: v.z + s * noise() }; }
    out.push(d);
  }
  return out;
}

const bowled = () => flyOverGrass({ x: 0.1, y: 9.4, z: 2.2 }, { x: 0.25, y: -35.5, z: -3.6 }, 1.2, 0.001);
const rmse = (xs: number[]) => Math.sqrt(xs.reduce((s, v) => s + v * v, 0) / xs.length);

function deliveryErrors(fps: number, seeds: number[], streak: number | null = null) {
  const truth = bowled();
  const first = truth.points[0].t;
  const end = truth.points.find((p) => p.y <= STUMPS_Y_BATTER)?.t ?? 0.6;
  const pace: number[] = [], bounce: number[] = [];
  for (const s of seeds) {
    const dets = film(truth, fps, first, end, s, { streak });
    const fit = fitDelivery(dets, STUMPS_Y_BATTER);
    if (!fit || !fit.bounce) continue;
    const v = velAt(truth, dets[0].t);
    pace.push(fit.pace - Math.hypot(v.x, v.y, v.z));
    const b = truth.firstBounce!;
    bounce.push(Math.hypot(fit.bounce.x - b.x, fit.bounce.y - b.y));
  }
  return { n: pace.length, pace: rmse(pace), bounce: rmse(bounce) };
}

function shotErrors(fps: number, seeds: number[], bat = false) {
  const exit = { speed: 30, dirDeg: 25, launchDeg: 12 };
  const truth = flyOverGrass({ x: 0, y: -9.04, z: 0.8 }, velocityFrom(exit.speed, exit.dirDeg, exit.launchDeg), 1.5, 0.001);
  const speed: number[] = [], dir: number[] = [], launch: number[] = [];
  const noise = rng(99);
  for (const s of seeds) {
    // The ball is only clearly visible for about a tenth of a second after contact, and it is small and fast: noisier readings
    const dets = film(truth, fps, 0, 0.12, s, { pos: 0.15 });
    const fit = fitShotExit(dets, bat ? { batDirDeg: exit.dirDeg + 9 * noise(), batSigmaDeg: 9, noise: { pos: 0.15, streak: 2.5 } } : { noise: { pos: 0.15, streak: 2.5 } });
    if (!fit) continue;
    speed.push(fit.speed - exit.speed); dir.push(fit.dirDeg - exit.dirDeg); launch.push(fit.launchDeg - exit.launchDeg);
  }
  return { n: speed.length, speed: rmse(speed), dir: rmse(dir), launch: rmse(launch) };
}

const SEEDS = Array.from({ length: 16 }, (_, i) => 1000 + i * 17);
const MANY = Array.from({ length: 60 }, (_, i) => 5000 + i * 31);

describe('delivery fit at 60, 120 and 240 fps', () => {
  const r = { 60: deliveryErrors(60, SEEDS), 120: deliveryErrors(120, SEEDS), 240: deliveryErrors(240, SEEDS) };

  it('fits every synthetic delivery', () => { for (const fps of [60, 120, 240] as const) expect(r[fps].n).toBe(SEEDS.length); });
  it('pace is within a few m/s at 60 fps and gets tighter with more frames', () => {
    expect(r[60].pace).toBeLessThan(2.5);
    expect(r[240].pace).toBeLessThan(r[120].pace);
    expect(r[120].pace).toBeLessThan(r[60].pace);
  });
  it('the bounce point is within about half a metre at 60 fps and gets tighter with more frames', () => {
    expect(r[60].bounce).toBeLessThan(0.5);
    expect(r[240].bounce).toBeLessThan(r[60].bounce);
  });
  it('blur streaks as velocity readings tighten pace at 60 fps', () => {
    const withStreak = deliveryErrors(60, SEEDS, 2.5);
    expect(withStreak.pace).toBeLessThan(r[60].pace);
  });
  afterAll(() => { if (process.env.NETLAB_REPORT) console.info('delivery rmse (pace m/s, bounce m)', JSON.stringify({ 60: r[60], 120: r[120], 240: r[240], streak60: deliveryErrors(60, SEEDS, 2.5) })); });
});

describe('shot exit at 60, 120 and 240 fps', () => {
  const r = { 60: shotErrors(60, MANY), 120: shotErrors(120, MANY), 240: shotErrors(240, MANY) };
  it('direction, launch and speed get tighter with frame rate', () => {
    expect(r[240].dir).toBeLessThan(r[120].dir);
    expect(r[120].dir).toBeLessThan(r[60].dir);
    expect(r[240].launch).toBeLessThan(r[60].launch);
    expect(r[240].speed).toBeLessThan(r[60].speed);
  });
  it('the bat swing direction from pose tightens the direction most when there are few ball frames', () => {
    const withBat = shotErrors(60, MANY, true);
    expect(withBat.dir).toBeLessThan(r[60].dir);
  });
  afterAll(() => { if (process.env.NETLAB_REPORT) console.info('shot rmse (speed m/s, dir deg, launch deg)', JSON.stringify({ 60: r[60], 120: r[120], 240: r[240], bat60: shotErrors(60, MANY, true) })); });
});

describe('capture rate', () => {
  const times = (fps: number, n = 30, drop = false) => Array.from({ length: n }, (_, i) => (i + (drop && i > 10 ? 1 : 0)) / fps);
  it('reads the real rate from frame times, even with a dropped frame', () => {
    expect(detectCaptureFps(times(60))).toBeCloseTo(60, 3);
    expect(detectCaptureFps(times(240, 60, true))).toBeCloseTo(240, 3);
  });
  it('asks for a faster camera setting below 60 fps', () => {
    const a = captureAdvice(30);
    expect(a.usable).toBe(false);
    expect(a.message).toMatch(/60 fps/);
    expect(captureAdvice(60).usable).toBe(true);
    expect(captureAdvice(120).tier).toBe('high');
    expect(captureAdvice(240).tier).toBe('very-high');
    expect(captureAdvice(null).usable).toBe(false);
  });
});
