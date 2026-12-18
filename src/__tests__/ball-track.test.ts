import { type BallColour, createKalman, createTracker, detectBounce, estimateSpeed, findCandidates, isBallColour, measureSwing } from '@/lib/analysis/ball-track';

const W = 480;
const H = 270;

// A green field with optional discs drawn on it
function frame(discs: { x: number; y: number; r: number; colour: [number, number, number] }[]) {
  const rgba = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) rgba.set([40, 120, 50, 255], i * 4);
  for (const disc of discs) {
    for (let y = Math.max(0, Math.floor(disc.y - disc.r)); y <= Math.min(H - 1, Math.ceil(disc.y + disc.r)); y++) {
      for (let x = Math.max(0, Math.floor(disc.x - disc.r)); x <= Math.min(W - 1, Math.ceil(disc.x + disc.r)); x++) {
        if (Math.hypot(x - disc.x, y - disc.y) <= disc.r) rgba.set([...disc.colour, 255], (y * W + x) * 4);
      }
    }
  }
  return rgba;
}

const RED: [number, number, number] = [200, 20, 30];
const WHITE: [number, number, number] = [250, 250, 250];

// A delivery from left to right that falls, bounces at frame 20 and rises
function ballAt(i: number) {
  const x = 30 + i * 10;
  const y = i <= 20 ? 60 + i * 8 : 220 - (i - 20) * 6;
  return { x, y };
}

describe('isBallColour', () => {
  it('knows red from grass, skin and white', () => {
    const grass: [number, number, number] = [40, 120, 50];
    const astro: [number, number, number] = [70, 140, 70];
    const skin: [number, number, number] = [224, 172, 140];
    expect(isBallColour(200, 20, 30, 'red')).toBe(true);
    expect(isBallColour(250, 250, 250, 'red')).toBe(false);
    expect(isBallColour(250, 250, 250, 'white')).toBe(true);
    expect(isBallColour(200, 20, 30, 'white')).toBe(false);
    // The pink match ball, and a paler one in bright sun
    expect(isBallColour(233, 70, 120, 'pink')).toBe(true);
    expect(isBallColour(245, 130, 180, 'pink')).toBe(true);
    expect(isBallColour(250, 250, 250, 'pink')).toBe(false);
    // Tennis and wind balls
    expect(isBallColour(205, 225, 50, 'yellow')).toBe(true);
    expect(isBallColour(250, 250, 250, 'yellow')).toBe(false);
    for (const ball of ['red', 'white', 'pink', 'yellow'] as const) {
      expect(isBallColour(...grass, ball)).toBe(false);
      expect(isBallColour(...astro, ball)).toBe(false);
      expect(isBallColour(...skin, ball)).toBe(false);
    }
  });
});

describe('findCandidates', () => {
  const options = { ball: 'red' as const, minRadius: 2, maxRadius: 20 };

  it('finds a moving ball and ignores a still one', () => {
    const still = { x: 400, y: 40, r: 6, colour: RED };
    const first = new Uint8Array(W * H);
    expect(findCandidates(frame([still, { x: 100, y: 100, r: 6, colour: RED }]), W, H, null, first, options)).toEqual([]);
    const second = new Uint8Array(W * H);
    const found = findCandidates(frame([still, { x: 120, y: 110, r: 6, colour: RED }]), W, H, first, second, options);
    expect(found).toHaveLength(1);
    expect(found[0].x).toBeCloseTo(120, 0);
    expect(found[0].y).toBeCloseTo(110, 0);
  });

  it('ignores things that are too big or too thin', () => {
    const first = new Uint8Array(W * H);
    findCandidates(frame([]), W, H, null, first, options);
    const shirt = frame([{ x: 200, y: 130, r: 45, colour: RED }]);
    expect(findCandidates(shirt, W, H, first, new Uint8Array(W * H), options)).toEqual([]);
    const line = frame([]);
    for (let x = 100; x < 140; x++) line.set([200, 20, 30, 255], (50 * W + x) * 4);
    expect(findCandidates(line, W, H, first, new Uint8Array(W * H), options)).toEqual([]);
  });
});

describe('measurements', () => {
  it('finds the bounce where falling turns to rising', () => {
    const path = Array.from({ length: 30 }, (_, i) => ballAt(i));
    expect(detectBounce(path)).toBe(20);
    expect(detectBounce(path.slice(0, 15))).toBeNull();
    expect(detectBounce([])).toBeNull();
  });

  it('measures swing to the bounce', () => {
    const path = Array.from({ length: 30 }, (_, i) => ballAt(i));
    expect(measureSwing(path, 20)).toBe(200);
    expect(measureSwing(path.slice(0, 2), null)).toBe(0);
  });

  it('turns pixels per frame into km/h', () => {
    // 20 px a frame across a 1000 px frame that is 20 m wide = 0.4 m a frame = 12 m/s at 30 fps
    const positions = Array.from({ length: 10 }, (_, i) => ({ frame: i, x: i * 20, y: 100, radius: 6, confidence: 1 }));
    expect(estimateSpeed(positions, 30, 20, 1000)).toBe(43.2);
    // The same ball seen only every other frame is no faster
    const gappy = positions.filter((p) => p.frame % 2 === 0).concat({ frame: 10, x: 200, y: 100, radius: 6, confidence: 1 });
    expect(estimateSpeed(gappy, 30, 20, 1000)).toBe(43.2);
    expect(estimateSpeed(positions.slice(0, 2), 30, 20, 1000)).toBeNull();
  });

  describe('release speed', () => {
    // 1000 px across a 20 m pitch, so 50 px a metre; a ball leaving the hand at 40 m/s (144 km/h) and slowing in the air
    const k = 0.0076;
    const v0 = 40;
    const fps = 60;
    const along = (t: number) => Math.log1p(k * v0 * t) / k;
    const at = (frame: number, extra = 0) => ({ frame, x: along(frame / fps) * 50 + extra, y: 100, radius: 6, confidence: 1 });

    it('reads the speed at release, above the average over the track', () => {
      const positions = Array.from({ length: 12 }, (_, i) => at(i));
      const release = estimateSpeed(positions, fps, 20, 1000)!;
      const averageKph = ((along(11 / fps) - 0) / (11 / fps)) * 3.6;
      expect(release).toBeGreaterThan(averageKph + 1);
      expect(Math.abs(release - v0 * 3.6)).toBeLessThan(3);
    });

    it('ignores everything after the bounce', () => {
      const before = Array.from({ length: 9 }, (_, i) => at(i));
      // After the bounce the picture slows a lot and turns around; none of it may count
      const after = Array.from({ length: 6 }, (_, i) => ({ frame: 9 + i, x: before[8].x - i * 4, y: 140, radius: 6, confidence: 1 }));
      const clean = estimateSpeed(before, fps, 20, 1000, 8);
      expect(estimateSpeed([...before, ...after], fps, 20, 1000, 8)).toBe(clean);
      expect(clean).not.toBeNull();
    });

    it('still gives a release estimate from three sightings', () => {
      const positions = [0, 1, 2].map((i) => at(i));
      const speed = estimateSpeed(positions, fps, 20, 1000)!;
      expect(Math.abs(speed - v0 * 3.6)).toBeLessThan(2);
    });

    it('falls back to the first stretch when the curve is not physical', () => {
      // A ball that appears to speed up hard is noise, not physics
      const positions = [0, 1, 2, 3, 4, 5].map((i) => ({ frame: i, x: i * i * 3 + i * 20, y: 100, radius: 6, confidence: 1 }));
      const speed = estimateSpeed(positions, fps, 20, 1000);
      expect(speed).not.toBeNull();
      // The first two intervals cover 23 + 29 px = 1.04 m in 2/60 s, about 112 km/h before the small drag correction
      expect(speed!).toBeGreaterThan(110);
      expect(speed!).toBeLessThan(116);
    });

    it('gives nothing outside a plausible range or without time passing', () => {
      const slow = Array.from({ length: 6 }, (_, i) => ({ frame: i, x: i, y: 100, radius: 6, confidence: 1 }));
      expect(estimateSpeed(slow, fps, 20, 1000)).toBeNull();
      const stuck = [0, 0, 0].map((frame) => ({ frame, x: 0, y: 0, radius: 6, confidence: 1 }));
      expect(estimateSpeed(stuck, fps, 20, 1000)).toBeNull();
    });
  });

  it('smooths a straight path', () => {
    const kalman = createKalman(0, 0);
    let last = { x: 0, y: 0 };
    for (let i = 0; i <= 20; i++) {
      kalman.correct(i * 10, i * 5);
      last = kalman.predict();
    }
    expect(last.x).toBeGreaterThan(195);
    expect(last.x).toBeLessThan(215);
    expect(last.y).toBeGreaterThan(97);
    expect(last.y).toBeLessThan(108);
  });
});

describe('createTracker', () => {
  function run(colour: [number, number, number], ball: BallColour, hideFrames: number[] = []) {
    // Frames are half the size of the "video", to check positions are scaled back up
    const tracker = createTracker({ videoWidth: W * 2, videoHeight: H * 2, ball });
    const distraction = { x: 440, y: 30, r: 7, colour };
    for (let i = 0; i < 36; i++) {
      const ball = ballAt(i);
      tracker.push(frame(hideFrames.includes(i) ? [distraction] : [distraction, { ...ball, r: 5, colour }]), W, H);
    }
    return tracker.finish();
  }

  it('follows a red ball, finds the bounce and reports full-size positions', () => {
    const result = run(RED, 'red');
    expect(result.frames_processed).toBe(36);
    expect(result.resolution).toEqual({ w: W * 2, h: H * 2 });
    expect(result.ball_positions.length).toBeGreaterThanOrEqual(33);
    // Every sighting is the moving ball, never the still one
    for (const p of result.ball_positions) {
      const truth = ballAt(p.frame);
      expect(Math.abs(p.x - truth.x * 2)).toBeLessThanOrEqual(3);
      expect(Math.abs(p.y - truth.y * 2)).toBeLessThanOrEqual(3);
    }
    expect(result.bounce_frame).not.toBeNull();
    // The ball is lowest at frame 20
    expect(Math.abs((result.bounce_frame as number) - 20)).toBeLessThanOrEqual(1);
    expect(result.bounce_point!.y).toBeGreaterThan(380);
    expect(result.pitch_map!.py).toBeGreaterThan(0.7);
    expect(result.swing_px).toBeGreaterThan(300);
    expect(result.speed_kph).toBeGreaterThan(0);
  });

  it('follows white, pink and yellow balls when told to', () => {
    expect(run(WHITE, 'white').ball_positions.length).toBeGreaterThanOrEqual(33);
    expect(run([233, 70, 120], 'pink').ball_positions.length).toBeGreaterThanOrEqual(33);
    expect(run([205, 225, 50], 'yellow').ball_positions.length).toBeGreaterThanOrEqual(33);
  });

  it('does not mistake a white ball for a pink one', () => {
    expect(() => run(WHITE, 'pink')).toThrow('No ball detected');
  });

  it('keeps the path going while the ball is hidden', () => {
    const result = run(RED, 'red', [8, 9, 10]);
    expect(result.ball_positions.some((p) => [8, 9, 10].includes(p.frame))).toBe(false);
    expect(result.ball_positions.some((p) => p.frame === 12)).toBe(true);
    expect(result.trajectory.length).toBe(35);
  });

  it('says so when there is no ball', () => {
    const tracker = createTracker({ videoWidth: W, videoHeight: H, ball: 'red' });
    for (let i = 0; i < 5; i++) tracker.push(frame([{ x: 100, y: 100, r: 6, colour: RED }]), W, H);
    expect(() => tracker.finish()).toThrow('No ball detected');
  });
});
