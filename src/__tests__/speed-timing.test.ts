import { estimateReleaseSpeed, scaleFromPoints, type Scale } from '@/lib/analysis/ball-speed';
import { describeFrameRate, frameStartTimes, parseMoov, windowTimingTrust } from '@/lib/analysis/clip-timing';
import { selectWindowFrames, trackReleaseWindow, WINDOW_REAL_SECONDS } from '@/lib/analysis/release-window';
import { moov, steady, type FrameRuns } from './helpers/mp4';

// Whole-chain tests: a ball is drawn frame by frame at the real moments each frame was shown,
// then read back through the clip's timing, the release-window reader, the ball detector and
// the speed fit. Nothing here knows the answer except the simulation that drew the ball.

const W = 960;
const H = 540;
const SCALE = scaleFromPoints({ x: 100, y: 500 }, { x: 900, y: 500 }, 8) as Scale; // 0.01 m a pixel
const START = { x: 60, y: 150 };
const RADIUS = 6;
const KPH = 80;
/** The same tolerance the speed tests use for a clean clip */
const TOLERANCE_KPH = 1.5;

/** Where a ball released at `kph` is `t` seconds later, slowed by air and pulled down by gravity */
function ballPath(kph: number, drag = 0.0085) {
  const dt = 1 / 4000;
  const steps = Math.ceil(0.7 / dt);
  const xs = new Float64Array(steps + 1);
  const ys = new Float64Array(steps + 1);
  let vx = kph / 3.6;
  let vy = 0;
  let x = 0;
  let y = 0;
  for (let i = 1; i <= steps; i++) {
    const speed = Math.hypot(vx, vy);
    vx += -drag * speed * vx * dt;
    vy += (9.81 - drag * speed * vy) * dt;
    x += vx * dt;
    y += vy * dt;
    xs[i] = x / SCALE.metresPerPixel;
    ys[i] = y / SCALE.metresPerPixel;
  }
  return (t: number) => {
    const at = Math.min(steps - 1, Math.max(0, t / dt));
    const i = Math.floor(at);
    const f = at - i;
    return { x: START.x + xs[i] + (xs[i + 1] - xs[i]) * f, y: START.y + ys[i] + (ys[i + 1] - ys[i]) * f };
  };
}

const BACKGROUND = (() => {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) rgba.set([40, 120, 50, 255], i * 4);
  return rgba;
})();

function render(cx: number, cy: number) {
  const rgba = BACKGROUND.slice();
  for (let y = Math.max(0, Math.floor(cy - RADIUS)); y <= Math.min(H - 1, Math.ceil(cy + RADIUS)); y++) {
    for (let x = Math.max(0, Math.floor(cx - RADIUS)); x <= Math.min(W - 1, Math.ceil(cx + RADIUS)); x++) {
      if (Math.hypot(x - cx, y - cy) <= RADIUS) rgba.set([200, 20, 30, 255], (y * W + x) * 4);
    }
  }
  return rgba;
}

/** `recordedFps` is the truth about how fast the camera ran, for drawing the ball; the reader has to work it out */
type Clip = { timescale: number; runs: FrameRuns; captureFps?: number; override?: number | null; recordedFps?: number };

async function readClip(clip: Clip, options: { dropTimestamps?: boolean } = {}) {
  const timing = parseMoov(moov({ timescale: clip.timescale, runs: clip.runs, captureFps: clip.captureFps }))!;
  const frameTimes = frameStartTimes(timing);
  const info = describeFrameRate({ frameTimes, frameTimesFrom: 'container', captureFps: timing.captureFps, override: clip.override ?? null });
  const path = ballPath(KPH);
  const nominalPlayback = clip.timescale / clip.runs[0][1];
  const trueTimeScale = clip.recordedFps ? nominalPlayback / clip.recordedFps : 1;
  const times = selectWindowFrames({ frameTimes, playbackFps: info.playbackFps, startMedia: 0, endMedia: WINDOW_REAL_SECONDS / info.timeScale });
  const window = await trackReleaseWindow({
    times,
    timeScale: info.timeScale,
    videoWidth: W,
    videoHeight: H,
    ball: 'red',
    seed: START,
    // The ball is released at the first frame; each frame shows where it is by then, in real time
    read: async (i) => {
      const p = path((times[i] - times[0]) * trueTimeScale);
      return { rgba: render(p.x, p.y), width: W, height: H };
    },
  });
  const sightings = options.dropTimestamps ? window.sightings.map((p) => ({ frame: p.frame, x: p.x, y: p.y })) : window.sightings;
  const speed = estimateReleaseSpeed(sightings, info.fps, SCALE, { timing: windowTimingTrust(info, window.realTimes) });
  return { info, speed, framesRead: times.length, sightings: window.sightings.length };
}

describe('release speed across frame rates', () => {
  it.each([30, 60, 120, 240])('recovers the release speed from a %i fps clip', async (fps) => {
    const { info, speed, framesRead, sightings } = await readClip(steady(fps, 4));
    expect(info.fps).toBe(fps);
    expect(speed.fps).toBe(fps);
    expect(speed.kph).not.toBeNull();
    expect(Math.abs((speed.kph as number) - KPH)).toBeLessThan(TOLERANCE_KPH);
    expect(speed.low as number).toBeLessThanOrEqual(KPH);
    expect(speed.high as number).toBeGreaterThanOrEqual(KPH);
    // Every native frame of the window was read, not a thinned-out sample
    expect(framesRead).toBeGreaterThanOrEqual(Math.floor(fps * WINDOW_REAL_SECONDS));
    expect(sightings).toBeGreaterThanOrEqual(Math.floor(fps * 0.25) - 1);
  });

  it('is trusted from 60 fps up and widened below 50', async () => {
    const thirty = await readClip(steady(30, 4));
    const sixty = await readClip(steady(60, 4));
    const oneTwenty = await readClip(steady(120, 4));
    expect(thirty.speed.timingTrusted).toBe(false);
    expect(thirty.speed.notes.join(' ')).toMatch(/only 30 fps/);
    expect(thirty.speed.notes.join(' ')).toMatch(/range is wider/);
    expect(sixty.speed.timingTrusted).toBe(true);
    expect(oneTwenty.speed.timingTrusted).toBe(true);
    const width = (r: typeof thirty) => ((r.speed.high as number) - (r.speed.low as number)) / (r.speed.kph as number);
    expect(width(thirty)).toBeGreaterThan(width(sixty));
    expect(thirty.speed.confidence).not.toBe('high');
  });

  it('reads more frames the faster the clip', async () => {
    const thirty = await readClip(steady(30, 4));
    const twoForty = await readClip(steady(240, 4));
    expect(twoForty.framesRead).toBeGreaterThan(thirty.framesRead * 6);
    expect(twoForty.sightings).toBeGreaterThan(thirty.sightings * 6);
  });
});

describe('variable frame rate', () => {
  // About 120 fps, with frames dropped: gaps of twice and three times the usual
  const vfr: Clip = { timescale: 24000, runs: [[12, 200], [1, 400], [14, 200], [1, 600], [60, 200]] };

  it('uses the real frame times, so dropped frames do not skew the speed', async () => {
    const { speed } = await readClip(vfr);
    expect(Math.abs((speed.kph as number) - KPH)).toBeLessThan(TOLERANCE_KPH + 1);
  });

  it('would be wrong if the frames were assumed to be evenly spaced', async () => {
    const stamped = await readClip(vfr);
    const assumed = await readClip(vfr, { dropTimestamps: true });
    const errorStamped = Math.abs((stamped.speed.kph as number) - KPH);
    const errorAssumed = Math.abs(((assumed.speed.kph ?? 0) as number) - KPH);
    expect(errorAssumed).toBeGreaterThan(errorStamped * 3);
    expect(errorAssumed).toBeGreaterThan(3);
  });

  it('says the frames were uneven and widens the range', async () => {
    const even = await readClip(steady(120, 4));
    const uneven = await readClip(vfr);
    expect(uneven.info.variable).toBe(true);
    expect(uneven.speed.timingTrusted).toBe(false);
    expect(uneven.speed.notes.join(' ')).toMatch(/not evenly spaced/);
    const width = (r: typeof even) => ((r.speed.high as number) - (r.speed.low as number)) / (r.speed.kph as number);
    expect(width(uneven)).toBeGreaterThan(width(even));
    expect(uneven.speed.confidence).not.toBe('high');
  });
});

describe('slow-motion clips', () => {
  // Stored to play at 30 fps, recorded at 240: each stored frame is 1/240 s of real time
  const slow = steady(30, 12);

  it('uses the recording rate the file declares', async () => {
    const { info, speed } = await readClip({ ...slow, captureFps: 240, recordedFps: 240 });
    expect(info.slowMotion).toBe(true);
    expect(info.fps).toBe(240);
    expect(info.playbackFps).toBe(30);
    expect(info.timeScale).toBeCloseTo(0.125, 6);
    expect(speed.fps).toBe(240);
    expect(speed.timingTrusted).toBe(true);
    expect(Math.abs((speed.kph as number) - KPH)).toBeLessThan(TOLERANCE_KPH);
  });

  it('uses the rate the player gives when the file does not say', async () => {
    const { info, speed } = await readClip({ ...slow, override: 240, recordedFps: 240 });
    expect(info.source).toBe('override');
    expect(Math.abs((speed.kph as number) - KPH)).toBeLessThan(TOLERANCE_KPH);
  });

  it('gives no speed rather than one eight times too low when nothing says it is slow-motion', async () => {
    const { info, speed } = await readClip({ ...slow, recordedFps: 240 });
    expect(info.slowMotion).toBe(false);
    expect(speed.kph).toBeNull();
    expect(speed.notes.join(' ')).toMatch(/outside the/);
  });

  it('handles 120 fps slow-motion played back at 30', async () => {
    // The ball now moves a quarter as far between stored frames, in real time
    const { info, speed } = await readClip({ ...steady(30, 12), captureFps: 120, recordedFps: 120 });
    expect(info.timeScale).toBeCloseTo(0.25, 6);
    expect(info.fps).toBe(120);
    expect(Math.abs((speed.kph as number) - KPH)).toBeLessThan(TOLERANCE_KPH);
  });
});
