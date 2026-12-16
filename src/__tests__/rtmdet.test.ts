import { DET_PAD, DET_SIZE, letterbox, parseDetections, toDetTensor } from '@/lib/analysis/rtmdet';

describe('letterbox', () => {
  it('shrinks a wide frame to fit the width and a tall one to fit the height, keeping its shape', () => {
    expect(letterbox(1920, 1080)).toEqual({ ratio: 640 / 1920, width: 640, height: 360 });
    expect(letterbox(1080, 1920)).toEqual({ ratio: 640 / 1920, width: 360, height: 640 });
  });
});

describe('toDetTensor', () => {
  it('is planar B, G, R and normalised with the official mean and std', () => {
    const n = DET_SIZE * DET_SIZE;
    const px = new Uint8ClampedArray(n * 4).fill(DET_PAD);
    px.set([200, 100, 50, 255], 0); // R=200 G=100 B=50
    const t = toDetTensor(px);
    expect(t).toHaveLength(3 * n);
    expect(t[0]).toBeCloseTo((50 - 103.53) / 57.375, 5);
    expect(t[n]).toBeCloseTo((100 - 116.28) / 57.12, 5);
    expect(t[2 * n]).toBeCloseTo((200 - 123.675) / 58.395, 5);
  });
});

describe('parseDetections', () => {
  const lb = letterbox(1920, 1080);
  it('keeps people above the score, maps the boxes back to the frame, and sorts by score', () => {
    const dets = [10, 20, 110, 220, 0.5, 30, 30, 90, 150, 0.9, 5, 5, 50, 50, 0.1, 200, 100, 300, 200, 0.95];
    const labels = [0, 0, 0, 16];                      // the last row is a dog
    const out = parseDetections(dets, labels, lb, 1920, 1080);
    expect(out.map((d) => d.score)).toEqual([0.9, 0.5]);
    expect(out[1].box).toEqual({ x: 30, y: 60, w: 300, h: 600 });
  });
  it('accepts int64 labels as the browser returns them, and clips to the frame', () => {
    const out = parseDetections([-5, -5, 100000, 100000, 0.8], BigInt64Array.from([BigInt(0)]), lb, 1920, 1080);
    expect(out[0].box).toEqual({ x: 0, y: 0, w: 1920, h: 1080 });
  });
  it('gives the same list for the same input', () => {
    const d = [1, 1, 50, 50, 0.7, 1, 1, 50, 50, 0.7];
    expect(parseDetections(d, [0, 0], lb, 1920, 1080)).toEqual(parseDetections(d, [0, 0], lb, 1920, 1080));
  });
});
