import { combineBatFrames, findBatLine, type Gray } from '@/lib/analysis/bat-line';

const W = 360, H = 360;

/** A background with mild noise and a bar drawn from `from` at `deg` from vertical (down is 0), lightly blurred */
function picture(bars: { from: { x: number; y: number }; deg: number; length: number; width: number; level: number }[], noise = 3, blur = 1): Gray {
  const data = new Float32Array(W * H);
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < data.length; i++) data[i] = 90 + (rand() - 0.5) * 2 * noise;
  for (const bar of bars) {
    const dx = Math.sin((bar.deg * Math.PI) / 180), dy = Math.cos((bar.deg * Math.PI) / 180);
    for (let s = 0; s < bar.length; s++) {
      for (let o = -bar.width / 2; o <= bar.width / 2; o += 0.5) {
        const x = Math.round(bar.from.x + dx * s - dy * o), y = Math.round(bar.from.y + dy * s + dx * o);
        if (x >= 0 && y >= 0 && x < W && y < H) data[y * W + x] = bar.level;
      }
    }
  }
  if (blur > 0) {
    const copy = Float32Array.from(data);
    for (let y = blur; y < H - blur; y++) for (let x = blur; x < W - blur; x++) {
      let sum = 0, n = 0;
      for (let j = -blur; j <= blur; j++) for (let i = -blur; i <= blur; i++) { sum += copy[(y + j) * W + x + i]; n += 1; }
      data[y * W + x] = sum / n;
    }
  }
  return { data, width: W, height: H };
}

const anchor = { x: 180, y: 120 };
const batterPx = 300;

describe('findBatLine', () => {
  it.each([0, 8, 25, 60, 90, 140, 170])('reads a bat leaving the hands at %i degrees to within 3', (deg) => {
    const img = picture([{ from: anchor, deg, length: 130, width: 7, level: 200 }]);
    const got = findBatLine(img, anchor, { batterPx });
    expect(got.ok).toBe(true);
    if (got.ok) {
      const upright = ((deg % 180) + 180) % 180;
      const want = Math.min(upright, 180 - upright);
      expect(Math.abs(got.angle - want)).toBeLessThan(3);
      expect(got.lengthPx).toBeGreaterThan(80);
    }
  });

  it('copes with hands marked a few pixels off the handle', () => {
    const img = picture([{ from: anchor, deg: 8, length: 130, width: 7, level: 200 }]);
    const got = findBatLine(img, { x: anchor.x + 4, y: anchor.y + 2 }, { batterPx });
    expect(got.ok).toBe(true);
    if (got.ok) expect(Math.abs(got.angle - 8)).toBeLessThan(4);
  });

  it('reads a dark bat on a lighter background as well', () => {
    const img = picture([{ from: anchor, deg: 20, length: 130, width: 7, level: 30 }]);
    const got = findBatLine(img, anchor, { batterPx });
    expect(got.ok).toBe(true);
    if (got.ok) expect(Math.abs(got.angle - 20)).toBeLessThan(3);
  });

  it('is the same every time for the same picture', () => {
    const img = picture([{ from: anchor, deg: 8, length: 130, width: 7, level: 200 }]);
    const a = findBatLine(img, anchor, { batterPx });
    const b = findBatLine(img, anchor, { batterPx });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('rejects a picture with no bat in it', () => {
    const got = findBatLine(picture([]), anchor, { batterPx });
    expect(got.ok).toBe(false);
  });

  it('rejects a stub that is too short to be a bat', () => {
    const got = findBatLine(picture([{ from: anchor, deg: 8, length: 30, width: 7, level: 200 }]), anchor, { batterPx });
    expect(got.ok).toBe(false);
    if (!got.ok) expect(got.why).toMatch(/short|straight edge/);
  });

  it('rejects two equally strong lines from the hands rather than guessing', () => {
    const got = findBatLine(picture([
      { from: anchor, deg: 8, length: 130, width: 7, level: 200 },
      { from: anchor, deg: 70, length: 130, width: 7, level: 200 },
    ]), anchor, { batterPx });
    expect(got.ok).toBe(false);
    if (!got.ok) expect(got.why).toMatch(/several/);
  });

  it('does not take the forearm for the bat when the elbow is passed', () => {
    // A strong strip toward the elbow (down-left) and a weaker bat going up
    const img = picture([
      { from: anchor, deg: 40, length: 130, width: 7, level: 230 },
      { from: anchor, deg: 180, length: 120, width: 7, level: 170 },
    ]);
    const elbow = { x: anchor.x + Math.sin((40 * Math.PI) / 180) * 100, y: anchor.y + Math.cos((40 * Math.PI) / 180) * 100 };
    const got = findBatLine(img, anchor, { batterPx, avoid: [elbow] });
    expect(got.ok).toBe(true);
    if (got.ok) expect(Math.abs(got.angle - 0)).toBeLessThan(4);
  });

  it('keeps inside a detected bat box when given one', () => {
    const img = picture([{ from: anchor, deg: 8, length: 130, width: 7, level: 200 }]);
    const got = findBatLine(img, anchor, { batterPx, area: { x: 120, y: 100, w: 140, h: 200 }, source: 'batBox' });
    if (!got.ok) throw new Error(got.why);
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.source).toBe('batBox');
  });
});

describe('combineBatFrames', () => {
  const f = (angle: number, strength: number, time = 0) => ({ angle, strength, lengthPx: 100, handle: { x: 0.5, y: 0.4 }, toe: { x: 0.52, y: 0.6 }, source: 'handAnchor' as const, time });
  it('takes the median of the clear frames', () => {
    const got = combineBatFrames([f(7, 3), f(9, 3), f(8, 2.8), f(40, 0.5)], 0, [], 5);
    expect(got.value).toBe(8);
    expect(got.frames).toBe(3);
  });
  it('gives no value from a single frame', () => {
    expect(combineBatFrames([f(8, 3)], 0, [], 5).value).toBeNull();
  });
  it('gives no value when the clear frames disagree', () => {
    expect(combineBatFrames([f(8, 3), f(50, 3)], 0, [], 5).value).toBeNull();
  });
});
