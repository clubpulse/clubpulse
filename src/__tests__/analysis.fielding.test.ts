import { analyseFielding, FIELDING_GUIDES, FIELDING_TYPES, FIELDING_METRIC_KEYS, isFieldingType } from '@/lib/analysis/fielding';
import { L, type Landmark } from '@/lib/analysis/pose-metrics';

const W = 1000, H = 1000;
type Over = Partial<Record<number, [number, number]>>;
// A standing player facing right, whole body in frame, joints in normalised coordinates.
function pose(over: Over = {}): Landmark[] {
  const base: Record<number, [number, number]> = {
    [L.nose]: [0.5, 0.15], [L.lShoulder]: [0.48, 0.3], [L.rShoulder]: [0.52, 0.3], [L.lElbow]: [0.47, 0.42], [L.rElbow]: [0.53, 0.42],
    [L.lWrist]: [0.47, 0.52], [L.rWrist]: [0.53, 0.52], [L.lHip]: [0.48, 0.55], [L.rHip]: [0.52, 0.55], [L.lKnee]: [0.48, 0.74], [L.rKnee]: [0.52, 0.74],
    [L.lAnkle]: [0.48, 0.92], [L.rAnkle]: [0.52, 0.92],
  };
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }));
  for (const [i, v] of Object.entries({ ...base, ...over }) as [string, [number, number]][]) lm[Number(i)] = { x: v[0], y: v[1], visibility: 1 };
  return lm;
}
const still = (n: number) => Array.from({ length: n }, () => pose());

describe('fielding analysis', () => {
  it('has the three types, each with a camera-angle guide and four measures', () => {
    expect(FIELDING_TYPES).toEqual(['throw', 'catch', 'ground_fielding']);
    for (const t of FIELDING_TYPES) {
      expect(FIELDING_GUIDES[t].steps.length).toBeGreaterThanOrEqual(3);
      expect(FIELDING_GUIDES[t].angle.length).toBeGreaterThan(5);
      expect(FIELDING_METRIC_KEYS(t)).toHaveLength(4);
    }
    expect(isFieldingType('throw')).toBe(true);
    expect(isFieldingType('batting')).toBe(false);
  });

  it('asks for a clearer clip when the whole body is not seen', () => {
    const cut = Array.from({ length: 20 }, () => pose({ [L.lAnkle]: [0.48, 1.2], [L.rAnkle]: [0.52, 1.2] }));
    for (const t of FIELDING_TYPES) {
      const r = analyseFielding(t, cut, W, H);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.problem).toBe('no-body');
    }
  });

  it('finds no action in a player standing still', () => {
    const r = analyseFielding('throw', still(30), W, H);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.problem).toBe('no-action');
  });

  it('scores a good throw highly and a low-elbow short-arm throw lower, with the top fault', () => {
    const run = (elbow: [number, number], wrist: [number, number], wristBefore: [number, number]) => {
      const f = still(25);
      f[10] = pose({ [L.rWrist]: wristBefore });
      f[11] = pose({ [L.rElbow]: elbow, [L.rWrist]: wrist, [L.lAnkle]: [0.4, 0.92], [L.rAnkle]: [0.62, 0.92] });
      for (let i = 12; i < 25; i++) f[i] = pose({ [L.rWrist]: [0.6, 0.7], [L.lAnkle]: [0.4, 0.92], [L.rAnkle]: [0.62, 0.92] });
      return analyseFielding('throw', f, W, H);
    };
    const good = run([0.6, 0.27], [0.74, 0.2], [0.35, 0.2]);
    const bad = run([0.58, 0.45], [0.62, 0.48], [0.35, 0.5]);
    expect(good.ok && bad.ok).toBe(true);
    if (good.ok && bad.ok) {
      expect(good.score).toBeGreaterThanOrEqual(70);
      expect(bad.score).toBeLessThan(good.score);
      expect(bad.topFault?.tip.length).toBeGreaterThan(10);
      expect(good.score).toBeGreaterThanOrEqual(0); expect(good.score).toBeLessThanOrEqual(100);
    }
  });

  it('scores a catch with hands together out in front above one with hands apart', () => {
    const mk = (lw: [number, number], rw: [number, number]) => {
      const f = still(30);
      for (let i = 12; i < 18; i++) f[i] = pose({ [L.lWrist]: lw, [L.rWrist]: rw, [L.lElbow]: [0.52, 0.42], [L.rElbow]: [0.56, 0.42] });
      for (let i = 18; i < 30; i++) f[i] = pose({ [L.lWrist]: [0.5, 0.4], [L.rWrist]: [0.52, 0.4] });
      return analyseFielding('catch', f, W, H);
    };
    const together = mk([0.64, 0.4], [0.66, 0.4]);
    const apart = mk([0.4, 0.45], [0.75, 0.45]);
    expect(together.ok && apart.ok).toBe(true);
    if (together.ok && apart.ok) expect(together.score).toBeGreaterThan(apart.score);
  });

  it('scores a low ground pick-up above an upright one', () => {
    const mk = (hipY: number, kneeY: number) => {
      const f = still(30);
      f[15] = pose({ [L.lWrist]: [0.62, 0.9], [L.rWrist]: [0.64, 0.9], [L.lHip]: [0.48, hipY], [L.rHip]: [0.52, hipY], [L.lKnee]: [0.56, kneeY], [L.rKnee]: [0.52, 0.8], [L.nose]: [0.6, hipY - 0.3] });
      return analyseFielding('ground_fielding', f, W, H);
    };
    const low = mk(0.78, 0.82), high = mk(0.56, 0.74);
    expect(low.ok && high.ok).toBe(true);
    if (low.ok && high.ok) expect(low.score).toBeGreaterThan(high.score);
  });
});
