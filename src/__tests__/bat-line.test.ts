import { MIN_BAT_SHARE, MIN_BAT_SHARE_FAR, combineBatFrames, findBatLine, minBatShare, type Gray } from '@/lib/analysis/bat-line';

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

  it('keeps inside a search area when given one', () => {
    const img = picture([{ from: anchor, deg: 8, length: 130, width: 7, level: 200 }]);
    const got = findBatLine(img, anchor, { batterPx, area: { x: 120, y: 100, w: 140, h: 200 } });
    if (!got.ok) throw new Error(got.why);
    expect(got.ok).toBe(true);
    if (got.ok) expect(got.source).toBe('handAnchor');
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
    expect(combineBatFrames([f(8, 3)], 5, [], 5).value).toBeNull();
  });
  it('gives no value when the clear frames disagree', () => {
    expect(combineBatFrames([f(8, 3), f(50, 3)], 5, [], 5).value).toBeNull();
  });
});

describe('combineBatFrames: agreement by angle, not by strength', () => {
  const f = (angle: number, strength: number, time: number) => ({ angle, strength, lengthPx: 100, handle: { x: 0.5, y: 0.5 }, toe: { x: 0.5 + 0.1 * Math.sin((angle * Math.PI) / 180), y: 0.5 + 0.1 * Math.cos((angle * Math.PI) / 180) }, source: 'handAnchor' as const, time });
  it('uses the frame at contact when the frames spread (IMG_1002: 5.6 at contact, 0.0 a frame later)', () => {
    const r = combineBatFrames([f(5.6, 2.45, 6.733), f(2, 2.5, 6.758), f(11, 3, 6.683)], 6.733, [], 5);
    expect(r.value).not.toBeNull();
    expect(r.frames).toBeLessThanOrEqual(2);
    expect(Math.abs((r.value as number) - 8.2)).toBeLessThanOrEqual(5);
  });
  it('a single clear frame at contact is a reading; a single frame far from contact is not', () => {
    expect(combineBatFrames([f(5.6, 2.45, 6.733)], 6.733, [], 5).value).toBeCloseTo(5.6, 1);
    expect(combineBatFrames([f(5.6, 2.45, 6.5)], 6.733, [], 5).value).toBeNull();
  });
  it('drops a frame far from the median and still reads the rest', () => {
    const r = combineBatFrames([f(5, 3, 1), f(6, 3, 1.03), f(40, 3, 1.06)], 1.03, [], 5);
    expect(r.frames).toBe(2);
    expect(r.value).toBeCloseTo(5.5, 0);
  });
  it('draws the line it reports: the angle of the drawn line equals the value', () => {
    const r = combineBatFrames([f(8, 3, 1), f(10, 3, 1.03), f(6, 3, 1.06)], 1.03, [], 5);
    const t = r.toe as { x: number; y: number }, h = r.handle as { x: number; y: number };
    const drawn = (Math.atan2(Math.abs(t.x - h.x), Math.abs(t.y - h.y)) * 180) / Math.PI;
    expect(drawn).toBeCloseTo(r.value as number, 0);
  });
  it('gives nothing when frames are weak or disagree', () => {
    expect(combineBatFrames([f(5, 1.6, 1), f(6, 1.7, 1.03)], 1, [], 5).value).toBeNull();
    expect(combineBatFrames([f(5, 3, 1), f(45, 3, 1.3)], 1, [], 5).value).toBeCloseTo(5, 0);
    expect(combineBatFrames([f(5, 3, 0.9), f(45, 3, 1.3)], 1, [], 5).value).toBeNull();
  });
});

describe('findBatLine: a line along the body is not the bat', () => {
  const W = 300, H = 300;
  const strip = (x0: number, y0: number, x1: number, y1: number, width = 5) => {
    const data = new Float32Array(W * H).fill(60);
    const len = Math.hypot(x1 - x0, y1 - y0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / (len * len);
      const dist = Math.abs(((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / len);
      if (u >= 0 && u <= 1 && dist <= width / 2) data[y * W + x] = 230;
    }
    return { data, width: W, height: H };
  };
  const body = [{ x: 120, y: 60 }, { x: 200, y: 60 }, { x: 200, y: 160 }, { x: 120, y: 160 }];
  it('rejects a line lying on the torso', () => {
    const r = findBatLine(strip(160, 150, 160, 70), { x: 160, y: 150 }, { batterPx: 300, body });
    expect(r.ok).toBe(false);
  });
  it('accepts a line that leaves the hands and ends clear of the body', () => {
    const r = findBatLine(strip(215, 160, 245, 40), { x: 215, y: 160 }, { batterPx: 300, body });
    expect(r.ok).toBe(true);
  });
});

describe('findBatLine: the bat centre line, not one edge', () => {
  const origin = { x: 150, y: 60 };
  const distToAxis = (p: { x: number; y: number }, deg: number) => {
    const dx = Math.sin((deg * Math.PI) / 180), dy = Math.cos((deg * Math.PI) / 180);
    return Math.abs((p.x - origin.x) * dy - (p.y - origin.y) * dx);
  };
  it('puts the line on the middle of a wide bat even when the hands sit on its edge', () => {
    const img = picture([{ from: origin, deg: 8, length: 140, width: 12, level: 210 }]);
    const got = findBatLine(img, { x: origin.x + 5, y: origin.y + 8 }, { batterPx: 300 });
    expect(got.ok).toBe(true);
    if (got.ok) {
      expect(Math.abs(got.angle - 8)).toBeLessThan(2);
      expect(distToAxis(got.toe, 8)).toBeLessThan(2.5);
      expect(distToAxis(got.handle, 8)).toBeLessThan(2.5);
    }
  });
  it('does not take a single edge for a bat', () => {
    const data = new Float32Array(W * H).fill(60);
    for (let y = 0; y < H; y++) for (let x = 170; x < W; x++) data[y * W + x] = 220;
    const got = findBatLine({ data, width: W, height: H }, { x: 170, y: 100 }, { batterPx: 300 });
    expect(got.ok).toBe(false);
  });
});

describe('a far batter\'s short bat', () => {
  it('lowers the shortest line for a batter who is a small part of the picture, and only for them', () => {
    expect(minBatShare(0.3)).toBe(MIN_BAT_SHARE);
    expect(minBatShare(0.2)).toBe(MIN_BAT_SHARE);
    expect(minBatShare(0.08)).toBe(MIN_BAT_SHARE_FAR);
    expect(minBatShare(0.05)).toBe(MIN_BAT_SHARE_FAR);
    const mid = minBatShare(0.14);
    expect(mid).toBeGreaterThan(MIN_BAT_SHARE_FAR);
    expect(mid).toBeLessThan(MIN_BAT_SHARE);
    expect(minBatShare(Number.NaN)).toBe(MIN_BAT_SHARE);
  });
  it('accepts a bat about 12% of the batter\'s height once the far threshold is given, and refuses it on the near one', () => {
    const img = picture([{ from: anchor, deg: 20, length: 36, width: 5, level: 210 }]);
    const near = findBatLine(img, anchor, { batterPx });
    expect(near.ok).toBe(false);
    if (!near.ok) expect(near.why).toContain('too short');
    const far = findBatLine(img, anchor, { batterPx, minShare: minBatShare(0.08) });
    expect(far.ok).toBe(true);
    if (far.ok) expect(Math.abs(far.angle - 20)).toBeLessThan(5);
  });
  it('still refuses a line that is shorter than the far threshold', () => {
    const img = picture([{ from: anchor, deg: 20, length: 18, width: 5, level: 210 }]);
    expect(findBatLine(img, anchor, { batterPx, minShare: minBatShare(0.08) }).ok).toBe(false);
  });
});
