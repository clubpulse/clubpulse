import { estimateReleaseSpeed, scaleFromPoints, type Scale, type Sighting } from '@/lib/analysis/ball-speed';

// A pitch marked along the picture: 20.12 m over 1000 px, so 0.02012 m a pixel
const SCALE = scaleFromPoints({ x: 100, y: 500 }, { x: 1100, y: 500 }, 20.12) as Scale;

// A ball leaving at `kph`, seen on the listed frames, moving along the marked line
function flight(kph: number, fps: number, frames: number[], start = { x: 150, y: 480 }, scale = SCALE): Sighting[] {
  const pixelsPerSecond = kph / 3.6 / scale.metresPerPixel;
  return frames.map((frame) => ({ frame, x: start.x + (pixelsPerSecond * frame) / fps, y: start.y }));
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
  it('reads a known speed back', () => {
    for (const kph of [60, 100, 140]) {
      const result = estimateReleaseSpeed(flight(kph, 30, range(3, 10)), 30, SCALE);
      expect(result.kph).toBeCloseTo(kph, 0);
      expect(result.basis).toBe('calibrated');
      expect(result.releaseFrame).toBe(3);
      expect(result.low!).toBeLessThanOrEqual(kph);
      expect(result.high!).toBeGreaterThanOrEqual(kph);
    }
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
    expect(close.kph).toBeCloseTo(far.kph as number, 0);
  });

  it('is proportional to the marked distance, which is why marking it matters', () => {
    const halved = scaleFromPoints({ x: 100, y: 500 }, { x: 1100, y: 500 }, 10.06) as Scale;
    const sightings = flight(100, 30, range(3, 10));
    expect(estimateReleaseSpeed(sightings, 30, halved).kph).toBeCloseTo(50, 0);
  });

  it('takes time from frame numbers, so missed frames do not change the speed', () => {
    const gappy = flight(100, 30, [3, 4, 6, 7, 10]);
    const result = estimateReleaseSpeed(gappy, 30, SCALE);
    expect(result.kph).toBeCloseTo(100, 0);
    expect(result.framesUsed).toBe(5);
  });

  it('leaves out a sighting that is clearly not the ball', () => {
    const sightings = flight(100, 30, range(3, 11));
    sightings[4] = { ...sightings[4], y: sightings[4].y + 70, x: sightings[4].x - 60 };
    const result = estimateReleaseSpeed(sightings, 30, SCALE);
    expect(result.kph).toBeGreaterThan(97);
    expect(result.kph).toBeLessThan(103);
    expect(result.notes.join(' ')).toMatch(/Ignored 1 sighting/);
  });

  it('stops at the bounce, where the ball slows', () => {
    const perFrame = (kph: number) => kph / 3.6 / SCALE.metresPerPixel / 30;
    // 100 kph to frame 6, then only 50 kph
    const track: Sighting[] = [];
    let x = 150;
    for (let frame = 3; frame <= 10; frame++) {
      track.push({ frame, x, y: 480 });
      x += perFrame(frame < 6 ? 100 : 50);
    }
    const cut = estimateReleaseSpeed(track, 30, SCALE, { bounceFrame: 7 });
    expect(cut.kph).toBeCloseTo(100, 0);
    // Without the cut-off the slower stretch drags the answer down
    expect(estimateReleaseSpeed(track, 30, SCALE).kph as number).toBeLessThan(90);
  });

  it('keeps the true speed inside its range on noisy clips', () => {
    const random = seeded(7);
    let inside = 0;
    const trials = 300;
    for (let i = 0; i < trials; i++) {
      const kph = 70 + random() * 70;
      const noisy = flight(kph, 30, range(2, 9)).map((s) => ({ ...s, x: s.x + (random() - 0.5) * 6, y: s.y + (random() - 0.5) * 6 }));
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
    expect(estimateReleaseSpeed(flight(100, 120, range(10, 40)), 120, SCALE).kph).toBeCloseTo(100, 0);
    expect(estimateReleaseSpeed(flight(100, 30, range(3, 10)), 0, SCALE).kph).toBeNull();
  });

  it('uses only the first quarter-second', () => {
    const early = flight(100, 30, range(0, 6));
    // Frames long after release at a very different pace must not move the answer
    const late = flight(40, 30, range(20, 30)).map((s) => ({ ...s, x: s.x + 2000 }));
    expect(estimateReleaseSpeed([...early, ...late], 30, SCALE).kph).toBeCloseTo(100, 0);
  });
});
