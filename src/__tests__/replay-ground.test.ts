import { GROUND, creaseLines, figureFrame, stumpPositions, type P3 } from '@/lib/replay/ground';

const frame = (): P3[] => {
  const f: P3[] = Array.from({ length: 33 }, () => [0.5, 0.5, 0]);
  f[0] = [0.5, 0.1, 0]; f[7] = [0.52, 0.11, 0]; f[8] = [0.48, 0.11, 0];
  f[23] = [0.52, 0.5, 0.1]; f[24] = [0.48, 0.5, 0.1];
  for (const i of [27, 28, 31, 32]) f[i] = [0.5, 0.9, 0.1];
  return f;
};

describe('ground', () => {
  it('uses real cricket measurements', () => {
    expect(GROUND.pitchLength).toBeCloseTo(20.12);
    expect(GROUND.poppingCreaseFromStumps).toBeCloseTo(1.22);
    expect(stumpPositions()).toHaveLength(6);
  });
  it('paints a popping and bowling crease and two return creases at each end', () => {
    expect(creaseLines()).toHaveLength(8);
  });
});

describe('figureFrame', () => {
  it('stands the figure on the ground at about the chosen height, hips over the origin', () => {
    const p = figureFrame(frame(), 1.8);
    expect(Math.min(p[27].y, p[28].y)).toBeCloseTo(0);
    expect(p[0].y).toBeGreaterThan(1.5);
    expect(p[0].y).toBeLessThan(1.8);
    expect((p[23].x + p[24].x) / 2).toBeCloseTo(0);
    expect((p[23].z + p[24].z) / 2).toBeCloseTo(0);
  });
});
