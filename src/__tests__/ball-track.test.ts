import { scaleFromPoints } from '@/lib/analysis/ball-speed';
import { type BallColour, createKalman, createTracker, detectBounce, findCandidates, isBallColour, measureSwing } from '@/lib/analysis/ball-track';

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
  function run(colour: [number, number, number], ball: BallColour, hideFrames: number[] = [], scale: ReturnType<typeof scaleFromPoints> = null) {
    // Frames are half the size of the "video", to check positions are scaled back up
    const tracker = createTracker({ videoWidth: W * 2, videoHeight: H * 2, ball, scale });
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
    // No distance was marked, so there is no speed to report
    expect(result.speed_kph).toBeNull();
    expect(result.speed.basis).toBe('uncalibrated');
    expect(result.calibration).toBeNull();
  });

  it('reports release speed once a distance is marked', () => {
    // The ball covers 12.8 px a frame in the small picture, so 25.6 in the full-size one, at 30 fps
    const scale = scaleFromPoints({ x: 100, y: 500 }, { x: 1000, y: 500 }, 20.12);
    const expected = 25.6 * 30 * (20.12 / 900) * 3.6;
    const result = run(RED, 'red', [], scale);
    expect(result.speed_kph).not.toBeNull();
    expect(Math.abs((result.speed_kph as number) - expected) / expected).toBeLessThan(0.05);
    expect(result.calibration).toEqual(scale);
    expect(result.speed.basis).toBe('calibrated');
    expect(result.speed.releaseFrame).toBe(result.ball_positions[0].frame);
    // Mark the same real distance over twice as many pixels: each pixel is worth half as much
    const longer = scaleFromPoints({ x: 100, y: 500 }, { x: 1900, y: 500 }, 20.12);
    expect(run(RED, 'red', [], longer).speed_kph as number).toBeCloseTo((result.speed_kph as number) / 2, -1);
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
