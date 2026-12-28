import { figureSequence, type Pose } from '@/lib/replay/figure';
import { headDirection, landmarkError, retargetPose } from '@/lib/replay/retarget';
import { replayData } from '@/dev-preview/fixtures';

const poses = (): Pose[] => figureSequence(replayData.world as never, { world: true, hand: replayData.hand });
const near = (a: number, b: number, e = 1e-9) => Math.abs(a - b) < e;

describe('retargetPose (presentation only)', () => {
  test('reads the pose and never changes it', () => {
    const p = poses(); const before = JSON.stringify(p);
    p.forEach((f) => retargetPose(f));
    expect(JSON.stringify(p)).toBe(before);
  });
  test('pelvis, wrists and ankles are the supported landmarks', () => {
    for (const f of poses()) {
      const t = retargetPose(f);
      const [wl, wr] = t.swapped ? [16, 15] : [15, 16], [al, ar] = t.swapped ? [28, 27] : [27, 28];
      expect(t.handL).toBe(f[wl]); expect(t.handR).toBe(f[wr]); expect(t.footL.p).toBe(f[al]); expect(t.footR.p).toBe(f[ar]);
      expect(near(t.pelvis.x, (f[23].x + f[24].x) / 2)).toBe(true); expect(near(t.pelvis.y, (f[23].y + f[24].y) / 2)).toBe(true);
    }
  });
  test('facing vectors are level unit vectors and the trunk lean is bounded', () => {
    for (const f of poses()) {
      const t = retargetPose(f);
      for (const v of [t.pelvisFwd, t.chestFwd]) { expect(v.y).toBe(0); expect(near(Math.hypot(v.x, v.z), 1, 1e-6)).toBe(true); }
      expect(t.lean).toBeGreaterThanOrEqual(-0.6); expect(t.lean).toBeLessThanOrEqual(0.9);
    }
  });
  test('the head follows the body when the nose is on the ears, and pitch is limited otherwise', () => {
    const f = poses()[0]; const fwd = { x: 1, y: 0, z: 0 };
    expect(headDirection(f, { x: f[0].x, y: f[0].y + 0.01, z: f[0].z }, fwd)).toEqual(fwd);
    const looksDown = { ...f.slice() } as unknown as Pose; const g = f.map((p) => ({ ...p })); g[0] = { x: 0.1, y: -1, z: 0 };
    const d = headDirection(g, { x: 0, y: 0, z: 0 }, fwd); expect(d.y).toBeGreaterThanOrEqual(-0.575); void looksDown;
  });
  test('bat runs grip to toe along the existing forearm rule', () => {
    const t = retargetPose(poses()[3]);
    expect(near(Math.hypot(t.bat.toe.x - t.bat.grip.x, t.bat.toe.y - t.bat.grip.y, t.bat.toe.z - t.bat.grip.z), 0.87, 1e-6)).toBe(true);
  });
  test('landmarkError is plain arithmetic', () => {
    expect(landmarkError([[{ x: 0, y: 0, z: 0 }, { x: 0, y: 0.1, z: 0 }]])).toEqual({ mean: 0.1, max: 0.1 });
  });
});
