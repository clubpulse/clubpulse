import { BONES, project, segment, type P3 } from '../../expo/lib/replay3d';
const frame = (): P3[] => Array.from({ length: 33 }, (_, i) => [0.5, i / 40, 0] as P3);
describe('replay3d', () => {
  it('uses only real landmark indexes', () => { for (const [a, b] of BONES) { expect(a).toBeLessThan(33); expect(b).toBeLessThan(33); } });
  it('centres on the hips and turns about them', () => {
    const f = frame(); f[23] = [0.4, 0.6, 0]; f[24] = [0.6, 0.6, 0]; f[11] = [0.6, 0.3, 0];
    const front = project(f, 0)[11]; expect(front.x).toBeCloseTo(0.1); expect(front.y).toBeCloseTo(-0.3);
    const side = project(f, Math.PI / 2)[11]; expect(side.x).toBeCloseTo(0, 5);
  });
  it('turning with no depth squeezes the figure, and a half turn flips it', () => {
    const f = frame(); f[23] = [0.4, 0.6, 0]; f[24] = [0.6, 0.6, 0]; f[11] = [0.6, 0.3, 0];
    expect(project(f, Math.PI)[11].x).toBeCloseTo(-0.1);
  });
  it('describes a line as centre, length and angle', () => {
    const s = segment({ x: 0, y: 0 }, { x: 0.3, y: 0.4 }, 10);
    expect(s.length).toBeCloseTo(5); expect(s.cx).toBeCloseTo(1.5); expect(s.cy).toBeCloseTo(2);
  });
});
