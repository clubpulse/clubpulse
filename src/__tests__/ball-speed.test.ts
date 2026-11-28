import { estimateReleaseSpeed, scaleFromPoints, type Scale, type Sighting } from '@/lib/analysis/ball-speed';

// A pitch marked along the picture: 20.12 m over 1000 px, so 0.02012 m a pixel
const SCALE = scaleFromPoints({ x: 100, y: 500 }, { x: 1100, y: 500 }, 20.12) as Scale;

/**
 * A delivery that leaves the hand at `kph` (first listed frame is the release) and is then slowed
 * by the air and pulled down by gravity. The drag used here is deliberately not the same as the
 * one the estimator assumes, so these tests do not just check the model against itself.
 */
function flight(
  kph: number,
  fps: number,
  frames: number[],
  start = { x: 150, y: 480 },
  scale = SCALE,
  options: { angleDeg?: number; drag?: number } = {},
): Sighting[] {
  const drag = options.drag ?? 0.0085;
  const angle = ((options.angleDeg ?? 0) * Math.PI) / 180;
  let vx = (kph / 3.6) * Math.cos(angle);
  let vy = (kph / 3.6) * Math.sin(angle); // down the picture is positive
  let x = 0;
  let y = 0;
  let t = 0;
  const dt = 1 / 2000;
  const first = frames[0];
  const out: Sighting[] = [];
  for (const frame of frames) {
    const until = (frame - first) / fps;
    while (t < until - 1e-12) {
      const step = Math.min(dt, until - t);
      const speed = Math.hypot(vx, vy);
      vx += -drag * speed * vx * step;
      vy += (9.81 - drag * speed * vy) * step;
      x += vx * step;
      y += vy * step;
      t += step;
    }
    out.push({ frame, x: start.x + x / scale.metresPerPixel, y: start.y + y / scale.metresPerPixel });
  }
  return out;
}
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// A small repeatable random source, so noisy tests do not wobble
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

describe('scaleFromPoints', () => {
  it('turns two tapped points into metres per pixel', () => {
    expect(SCALE.metresPerPixel).toBeCloseTo(0.02012, 6);
    expect(SCALE.directionRad).toBeCloseTo(0, 6);
    expect(SCALE.relativeError).toBeGreaterThan(0);
    expect(SCALE.relativeError).toBeLessThan(0.02);
  });

  it('refuses points that are too close, or a distance that is not positive', () => {
    expect(scaleFromPoints({ x: 0, y: 0 }, { x: 30, y: 0 }, 20.12)).toBeNull();
    expect(scaleFromPoints({ x: 0, y: 0 }, { x: 500, y: 0 }, 0)).toBeNull();
    expect(scaleFromPoints({ x: 0, y: 0 }, { x: 500, y: 0 }, -3)).toBeNull();
  });

  it('is coarser the shorter the marked line', () => {
    const short = scaleFromPoints({ x: 0, y: 0 }, { x: 100, y: 0 }, 20.12) as Scale;
    expect(short.relativeError).toBeGreaterThan(SCALE.relativeError);
  });
});

describe('estimateReleaseSpeed', () => {
  it('reads the release speed of a known delivery', () => {
    for (const kph of [60, 100, 140]) {
      const result = estimateReleaseSpeed(flight(kph, 30, range(3, 10)), 30, SCALE);
      expect(Math.abs((result.kph as number) - kph)).toBeLessThan(1.5);
      expect(result.basis).toBe('calibrated');
      expect(result.releaseFrame).toBe(3);
      expect(result.low!).toBeLessThanOrEqual(kph);
      expect(result.high!).toBeGreaterThanOrEqual(kph);
    }
  });

  it('works back to release rather than reporting the average over the window', () => {
    // 140 kph, released slightly downward: the ball is already slowing by the time it is measured
    const result = estimateReleaseSpeed(flight(140, 30, range(3, 10), undefined, SCALE, { angleDeg: 5 }), 30, SCALE);
    expect(result.meanKph).not.toBeNull();
    // The plain average undershoots the release speed by a few kph...
    expect(140 - (result.meanKph as number)).toBeGreaterThan(2);
    // ...and the corrected figure is closer to the truth than the average is
    expect(Math.abs((result.kph as number) - 140)).toBeLessThan(Math.abs((result.meanKph as number) - 140));
    expect(Math.abs((result.kph as number) - 140)).toBeLessThan(2.5);
    expect(result.releaseCorrectionKph).toBeGreaterThan(0);
    expect((result.kph as number) - (result.meanKph as number)).toBeCloseTo(result.releaseCorrectionKph, 0);
  });

  it('gives no speed without a marked distance', () => {
    const result = estimateReleaseSpeed(flight(100, 30, range(3, 10)), 30, null);
    expect(result.kph).toBeNull();
    expect(result.confidence).toBe('none');
    expect(result.basis).toBe('uncalibrated');
    expect(result.notes.join(' ')).toMatch(/Mark a known distance/);
  });

  it('does not change with how far the phone is zoomed, once marked', () => {
    // Same delivery filmed twice as close: the ball and the marked line both double in pixels
    const near = scaleFromPoints({ x: 100, y: 500 }, { x: 2100, y: 500 }, 20.12) as Scale;
    const far = estimateReleaseSpeed(flight(100, 30, range(3, 10)), 30, SCALE);
    const close = estimateReleaseSpeed(flight(100, 30, range(3, 10), { x: 300, y: 480 }, near), 30, near);
    expect(Math.abs((close.kph as number) - (far.kph as number))).toBeLessThan(0.3);
  });

  it('depends on the marked distance, which is why marking it matters', () => {
    // The same pixels read against half the distance mean about half the speed
    const halved = scaleFromPoints({ x: 100, y: 500 }, { x: 1100, y: 500 }, 10.06) as Scale;
    const kph = estimateReleaseSpeed(flight(100, 30, range(3, 10)), 30, halved).kph as number;
    expect(kph).toBeGreaterThan(47);
    expect(kph).toBeLessThan(54);
  });

  it('takes time from frame numbers, so missed frames do not change the speed', () => {
    const gappy = flight(100, 30, [3, 4, 6, 7, 10]);
    const result = estimateReleaseSpeed(gappy, 30, SCALE);
    expect(Math.abs((result.kph as number) - 100)).toBeLessThan(2);
    expect(result.framesUsed).toBe(5);
  });

  it('leaves out a sighting that is clearly not the ball', () => {
    const sightings = flight(100, 30, range(3, 11));
    sightings[4] = { ...sightings[4], y: sightings[4].y + 70, x: sightings[4].x - 60 };
    const result = estimateReleaseSpeed(sightings, 30, SCALE);
    expect(Math.abs((result.kph as number) - 100)).toBeLessThan(3);
    expect(result.notes.join(' ')).toMatch(/Ignored 1 sighting/);
  });

  it('stops at the bounce, where the ball slows', () => {
    const before = flight(100, 30, range(3, 6));
    const last = before[before.length - 1];
    // After the bounce the ball is only going 40 kph
    const slow = (40 / 3.6 / SCALE.metresPerPixel) / 30;
    const after = range(7, 10).map((frame) => ({ frame, x: last.x + slow * (frame - 6), y: last.y }));
    const cut = estimateReleaseSpeed([...before, ...after], 30, SCALE, { bounceFrame: 7 });
    expect(Math.abs((cut.kph as number) - 100)).toBeLessThan(2);
    // Without the cut-off the slow stretch drags the answer down
    expect(estimateReleaseSpeed([...before, ...after], 30, SCALE).kph as number).toBeLessThan(90);
  });

  it('keeps the true release speed inside its range on noisy clips', () => {
    const random = seeded(7);
    let inside = 0;
    const trials = 300;
    for (let i = 0; i < trials; i++) {
      const kph = 70 + random() * 70;
      const angleDeg = random() * 8;
      const noisy = flight(kph, 30, range(2, 9), undefined, SCALE, { angleDeg }).map((s) => ({
        ...s,
        x: s.x + (random() - 0.5) * 6,
        y: s.y + (random() - 0.5) * 6,
      }));
      const result = estimateReleaseSpeed(noisy, 30, SCALE);
      if (result.kph !== null && kph >= (result.low as number) && kph <= (result.high as number)) inside++;
    }
    // The range claims about 95%, so it should hold at least 90% of the time
    expect(inside / trials).toBeGreaterThanOrEqual(0.9);
  });

  it('is more certain with more frames', () => {
    const random = seeded(11);
    const jitter = (list: Sighting[]) => list.map((s) => ({ ...s, x: s.x + (random() - 0.5) * 4, y: s.y + (random() - 0.5) * 4 }));
    const few = estimateReleaseSpeed(jitter(flight(100, 30, range(3, 6))), 30, SCALE);
    const many = estimateReleaseSpeed(jitter(flight(100, 30, range(3, 10))), 30, SCALE);
    expect(many.high! - many.low!).toBeLessThan(few.high! - few.low!);
  });

  it('gives no speed when the ball was seen too few times', () => {
    const result = estimateReleaseSpeed(flight(100, 30, [3, 4, 5]), 30, SCALE);
    expect(result.kph).toBeNull();
    expect(result.notes.join(' ')).toMatch(/too few frames/);
  });

  it('gives no speed for a result nobody could bowl', () => {
    expect(estimateReleaseSpeed(flight(300, 30, range(3, 8)), 30, SCALE).kph).toBeNull();
    expect(estimateReleaseSpeed(flight(8, 30, range(3, 12)), 30, SCALE).kph).toBeNull();
    expect(estimateReleaseSpeed(flight(300, 30, range(3, 8)), 30, SCALE).notes.join(' ')).toMatch(/outside the/);
  });

  it('gives no speed when the path is too scattered to trust', () => {
    const random = seeded(3);
    const wild = flight(100, 30, range(3, 8)).map((s) => ({ ...s, x: s.x + (random() - 0.5) * 120, y: s.y + (random() - 0.5) * 120 }));
    expect(estimateReleaseSpeed(wild, 30, SCALE).kph).toBeNull();
  });

  it('marks down a ball travelling across the line that was marked', () => {
    const up = scaleFromPoints({ x: 600, y: 100 }, { x: 600, y: 1100 }, 20.12) as Scale;
    const result = estimateReleaseSpeed(flight(100, 30, range(3, 10)), 30, up);
    expect(result.confidence).toBe('low');
    expect(result.notes.join(' ')).toMatch(/off the line you marked/);
  });

  it('rates a clean, side-on, well-marked clip high', () => {
    expect(estimateReleaseSpeed(flight(100, 30, range(3, 10)), 30, SCALE).confidence).toBe('high');
  });

  it('copes with a frame rate other than 30', () => {
    const fast = estimateReleaseSpeed(flight(100, 120, range(10, 40)), 120, SCALE);
    expect(Math.abs((fast.kph as number) - 100)).toBeLessThan(1.5);
    expect(estimateReleaseSpeed(flight(100, 30, range(3, 10)), 0, SCALE).kph).toBeNull();
  });

  it('uses only the first quarter-second', () => {
    const early = flight(100, 30, range(0, 6));
    // Frames long after release at a very different pace must not move the answer
    const late = flight(40, 30, range(20, 30)).map((s) => ({ ...s, x: s.x + 2000 }));
    expect(Math.abs((estimateReleaseSpeed([...early, ...late], 30, SCALE).kph as number) - 100)).toBeLessThan(2);
  });
});
