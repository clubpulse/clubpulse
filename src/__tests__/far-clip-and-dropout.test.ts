/** @jest-environment jsdom */
import { retakeLine, retakePlan } from '@/lib/analysis/metric-confidence';
import { L } from '@/lib/analysis/pose-metrics';
import { clipFit, fillShortGaps, fitToPanel, paintOverlay, smoothOverlayFrame, type OverlayPoint } from '@/lib/analysis/pose-overlay';

const m = (key: string, confidence: string, clearReason?: 'far' | 'bat' | 'hidden' | 'track') => ({ key, confidence, clearReason });

describe('far clip retake', () => {
  it('skipped far and bat checks with clear checks left do not cause a retake or blur wording', () => {
    const plan = retakePlan([
      m('headOverKnee', 'low', 'far'), m('headStability', 'high'), m('frontElbow', 'high'), m('kneeFlex', 'medium'),
      m('headLevel', 'low', 'far'), m('batSwingPlane', 'low', 'bat'), m('shoulderLevel', 'low', 'far'),
    ], 'batting', 'side');
    expect(plan.line).toBeNull();
    expect(plan.withhold).toBe(false);
  });

  it('head stability low only from jitter is set aside when two other measures are clear', () => {
    const plan = retakePlan([m('headOverKnee', 'high'), m('headStability', 'low', 'track'), m('frontElbow', 'high'), m('kneeFlex', 'high')], 'batting', 'side');
    expect(plan.line).toBeNull();
    expect(plan.withhold).toBe(false);
  });

  it('never says blurred, and names the metric that failed', () => {
    expect(retakeLine('armStraightness', 'track', 'side')).toMatch(/^Arm was hard to track/);
    expect(retakeLine('frontKnee', 'track', 'side')).toMatch(/^Knee was hard to track/);
    expect(retakeLine('clip', 'track', 'side')).toMatch(/^Some joints were hard to track/);
    expect(retakeLine('headStability', 'blur', 'side')).not.toMatch(/blur/i);
    const plan = retakePlan([m('armStraightness', 'low', 'track'), m('frontKnee', 'low', 'track'), m('headStability', 'low', 'track')], 'bowling', 'side');
    expect(plan.line).not.toMatch(/blur/i);
  });
});

const frameWith = (visible: Partial<Record<number, boolean>>, x = 0.5): OverlayPoint[] => Array.from({ length: 33 }, (_, j) => ({
  x: x + (j % 5) * 0.01, y: 0.1 + (j % 11) * 0.07, visibility: visible[j] === false ? 0.3 : 1,
}));

describe('skeleton dropout', () => {
  it('restores a knee missing for 3 frames, display only', () => {
    const frames = [frameWith({}), frameWith({}), frameWith({ [L.rKnee]: false }), frameWith({ [L.rKnee]: false }), frameWith({ [L.rKnee]: false }), frameWith({}), frameWith({})];
    const out = fillShortGaps(frames, 3);
    expect(out[L.rKnee].visibility).toBeGreaterThanOrEqual(0.5);
    expect(out[L.rKnee].y).toBeCloseTo(frames[1][L.rKnee].y, 5);
    expect(frames[3][L.rKnee].visibility).toBe(0.3);
    expect(smoothOverlayFrame(frames, 3)[L.rKnee].visibility).toBeGreaterThanOrEqual(0.5);
  });

  it('does not bridge a long gap or a gap with no sighting on one side', () => {
    const gap = (n: number) => Array.from({ length: n + 2 }, (_, i) => (i === 0 || i === n + 1 ? frameWith({}) : frameWith({ [L.rKnee]: false })));
    expect(fillShortGaps(gap(8), 4)[L.rKnee].visibility).toBe(0.3);
    expect(fillShortGaps([frameWith({ [L.rKnee]: false }), frameWith({})], 0)[L.rKnee].visibility).toBe(0.3);
  });

  it('draws no node without a bone, and bridges hip to ankle when only the knee is missing', () => {
    const calls: { arcs: number } = { arcs: 0 };
    const ctx = new Proxy({ canvas: { width: 400, height: 500 }, getTransform: () => ({ a: 1, d: 1 }), createLinearGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 10 }) } as Record<string, unknown>, {
      get: (t, k: string) => (k in t ? t[k] : k === 'arc' ? () => { calls.arcs += 1; } : () => undefined),
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    const body = (kneeSeen: boolean, shinSeen: boolean) => {
      const p: OverlayPoint[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }));
      const set = (i: number, x: number, y: number, v = 1) => { p[i] = { x, y, visibility: v }; };
      set(L.lShoulder, 150, 100); set(L.rShoulder, 250, 100); set(L.lHip, 160, 250); set(L.rHip, 240, 250);
      set(L.lKnee, 160, 330, kneeSeen ? 1 : 0); set(L.lAnkle, 160, 420, shinSeen ? 1 : 0);
      set(L.rKnee, 240, 330); set(L.rAnkle, 240, 420);
      return p;
    };
    const opts = { mode: 'batting' as const, hand: 'right' as const, panel: true };
    calls.arcs = 0; paintOverlay(ctx, body(true, true), opts); const full = calls.arcs;
    calls.arcs = 0; paintOverlay(ctx, body(false, true), opts); const noKnee = calls.arcs;
    calls.arcs = 0; paintOverlay(ctx, body(false, false), opts); const noLeg = calls.arcs;
    expect(noKnee).toBeGreaterThan(noLeg);
    expect(full).toBeGreaterThan(noKnee);
  });

  it('keeps one scale for the clip and fits the whole body in the panel', () => {
    const full = (dx: number) => frameWith({}, dx);
    const frames = Array.from({ length: 20 }, (_, i) => (i === 7 ? frameWith({ [L.lAnkle]: false, [L.rAnkle]: false, [L.lKnee]: false, [L.rKnee]: false }) : full(0.4)));
    const fit = clipFit(frames, 400, 500);
    expect(fit).not.toBeNull();
    const px = (lm: OverlayPoint[]) => lm.map((p) => ({ x: p.x * 400, y: p.y * 500, visibility: p.visibility }));
    const a = fitToPanel(px(frames[3]), 400, 500, fit), b = fitToPanel(px(frames[7]), 400, 500, fit);
    // Same scale on a normal frame and a dropout frame: the shoulder-to-hip gap is the same
    expect(b[L.lHip].y - b[L.lShoulder].y).toBeCloseTo(a[L.lHip].y - a[L.lShoulder].y, 3);
    const ys = [L.nose, L.lAnkle, L.rAnkle].map((i) => a[i].y);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...ys)).toBeLessThanOrEqual(500);
  });
});
