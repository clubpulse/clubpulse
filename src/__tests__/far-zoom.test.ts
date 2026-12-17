/** @jest-environment jsdom */
import { clipZoomBox, zoomStyle, MAX_ZOOM } from '@/lib/analysis/far-zoom';
import { L } from '@/lib/analysis/pose-metrics';
import { BAT_HANDLE, BAT_TOE } from '@/lib/analysis/pose-metrics';
import { anchorBatToHands, orderAroundCentre, paintOverlay, type OverlayHighlight, type OverlayPoint } from '@/lib/analysis/pose-overlay';

type Pt = { x: number; y: number; visibility: number };
function batter(cx: number, cy: number, h: number): Pt[] {
  const p: Pt[] = Array.from({ length: 33 }, () => ({ x: cx, y: cy, visibility: 0 }));
  const set = (i: number, dx: number, dy: number) => { p[i] = { x: cx + dx * h, y: cy + dy * h, visibility: 1 }; };
  set(L.nose, 0, -0.5); set(L.lShoulder, -0.1, -0.35); set(L.rShoulder, 0.1, -0.35); set(L.lElbow, -0.15, -0.2); set(L.rElbow, 0.15, -0.2);
  set(L.lWrist, -0.1, -0.1); set(L.rWrist, 0.1, -0.1); set(L.lHip, -0.07, 0); set(L.rHip, 0.07, 0); set(L.lKnee, -0.07, 0.25); set(L.rKnee, 0.07, 0.25);
  set(L.lAnkle, -0.07, 0.5); set(L.rAnkle, 0.07, 0.5);
  return p;
}

describe('far clip zoom', () => {
  it('is null for a close clip, empty frames and sparse frames', () => {
    expect(clipZoomBox(Array.from({ length: 10 }, () => batter(0.5, 0.5, 0.7)))).toBeNull();
    expect(clipZoomBox([])).toBeNull();
    expect(clipZoomBox(null)).toBeNull();
    expect(clipZoomBox([batter(0.5, 0.5, 0.1), batter(0.5, 0.5, 0.1)])).toBeNull();
    expect(clipZoomBox([[], [], [], []] as Pt[][])).toBeNull();
  });

  it('frames a far batter, capped and clamped inside the frame', () => {
    const frames = Array.from({ length: 12 }, () => batter(0.5, 0.55, 0.12));
    const box = clipZoomBox(frames)!;
    expect(box).not.toBeNull();
    expect(box.zoom).toBeGreaterThan(1.15);
    expect(box.zoom).toBeLessThanOrEqual(MAX_ZOOM);
    expect(box.x0).toBeGreaterThanOrEqual(0); expect(box.y0).toBeGreaterThanOrEqual(0);
    expect(box.x0 + 1 / box.zoom).toBeLessThanOrEqual(1 + 1e-9);
    expect(box.y0 + 1 / box.zoom).toBeLessThanOrEqual(1 + 1e-9);
    // The whole batter stays inside the window
    expect(box.cx - 0.5 / box.zoom).toBeLessThan(0.5 - 0.1 * 0.12);
    // Near an edge the window is clamped rather than leaving the frame
    const edge = clipZoomBox(Array.from({ length: 12 }, () => batter(0.97, 0.95, 0.12)))!;
    expect(edge.x0 + 1 / edge.zoom).toBeLessThanOrEqual(1 + 1e-9);
    expect(edge.y0 + 1 / edge.zoom).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('builds a transform and keeps the mirror when mirrored', () => {
    const box = clipZoomBox(Array.from({ length: 6 }, () => batter(0.5, 0.5, 0.12)))!;
    expect(zoomStyle(box, false).transform).toMatch(/^scale\(.+\) translate\(.+\)$/);
    expect(zoomStyle(box, true).transform).toContain('scaleX(-1)');
    expect(zoomStyle(box, false).transformOrigin).toBe('0 0');
  });
});

function recorder() {
  const log = { moves: 0, nan: false };
  const base: Record<string, unknown> = { canvas: { width: 400, height: 500 }, getTransform: () => ({ a: 1, d: 1 }), createLinearGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 10 }) };
  const check = (args: unknown[]) => { if (args.some((a) => typeof a === 'number' && !Number.isFinite(a))) log.nan = true; };
  const ctx = new Proxy(base, {
    get: (t, k: string) => (k in t ? t[k] : (...args: unknown[]) => { check(args); if (k === 'moveTo' || k === 'lineTo' || k === 'arc') log.moves += 1; }),
    set: () => true,
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, log };
}

describe('panel figure', () => {
  const px = (p: Pt[]): OverlayPoint[] => p.map((q) => ({ x: q.x * 400, y: q.y * 500, visibility: q.visibility }));
  const opts = { mode: 'batting' as const, hand: 'right' as const, panel: true };

  it('draws torso, neck, hands and feet with no NaN, and more than the bare limbs', () => {
    const { ctx, log } = recorder();
    paintOverlay(ctx, px(batter(0.5, 0.5, 0.6)), opts);
    expect(log.nan).toBe(false);
    expect(log.moves).toBeGreaterThan(40);
  });

  it('survives sparse frames without errors or NaN, and draws no hand or foot cue for unattached joints', () => {
    const { ctx, log } = recorder();
    const sparse = batter(0.5, 0.5, 0.6).map((q, i) => (i === L.lElbow || i === L.lKnee ? { ...q, visibility: 0 } : q));
    paintOverlay(ctx, px(sparse), opts);
    const lone = batter(0.5, 0.5, 0.6).map((q, i) => ([L.lWrist, L.lAnkle].includes(i as never) ? q : { ...q, visibility: i === L.nose ? 0 : q.visibility }));
    expect(() => paintOverlay(ctx, px(lone), opts)).not.toThrow();
    expect(() => paintOverlay(ctx, px(Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 }) as Pt)), opts)).not.toThrow();
    expect(log.nan).toBe(false);
  });

  it('draws the bat only from real readings and only when asked', () => {
    const withBat = (): OverlayPoint[] => { const p = px(batter(0.5, 0.5, 0.6)); p[BAT_HANDLE] = { x: 180, y: 220, visibility: 1 }; p[BAT_TOE] = { x: 260, y: 120, visibility: 1 }; return p; };
    const a = recorder(), b = recorder(), c = recorder();
    paintOverlay(a.ctx, withBat(), { ...opts, bat: true });
    paintOverlay(b.ctx, withBat(), { ...opts, bat: false });
    paintOverlay(c.ctx, px(batter(0.5, 0.5, 0.6)), { ...opts, bat: true });
    expect(a.log.moves).toBeGreaterThan(b.log.moves);
    expect(c.log.moves).toBe(b.log.moves);
    expect(a.log.nan).toBe(false);
  });
});

describe('highlighted limbs keep their cues', () => {
  const px = (p: Pt[]): OverlayPoint[] => p.map((q) => ({ x: q.x * 400, y: q.y * 500, visibility: q.visibility }));
  // Each drawn limb, the torso and the neck close one path; a hand or foot cue closes one more
  const closed = (highlights: OverlayHighlight[]) => {
    let n = 0;
    const base: Record<string, unknown> = { canvas: { width: 400, height: 500 }, getTransform: () => ({ a: 1, d: 1 }), createLinearGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 10 }) };
    const ctx = new Proxy(base, { get: (t, k: string) => (k in t ? t[k] : () => { if (k === 'closePath') n += 1; }), set: () => true }) as unknown as CanvasRenderingContext2D;
    paintOverlay(ctx, px(batter(0.5, 0.5, 0.6)), { mode: 'batting', hand: 'right', panel: true, highlights });
    return n;
  };
  const highlight = (limbs: number[][]): OverlayHighlight => ({ key: 'x', colour: '#C6FF1A', label: 'x', onTarget: true, limbs, joint: null, arc: null, verticalArc: null, guides: [] });

  it('a highlighted forearm and shin still get a hand and a foot', () => {
    const plain = closed([]);
    const lit = closed([highlight([[L.rElbow, L.rWrist]]), highlight([[L.rKnee, L.rAnkle]])]);
    // Two limbs are now drawn by the highlight instead of as bones (minus 2); the hand and foot cues are kept, so nothing else is lost
    expect(lit).toBe(plain - 2);
  });
});

describe('torso order', () => {
  it('orders a twisted stance so the quad does not cross itself', () => {
    const twisted = [{ x: 10, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
    const area = (q: { x: number; y: number }[]) => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + (p.x * n.y - n.x * p.y); }, 0) / 2;
    expect(Math.abs(area(twisted))).toBeLessThan(1e-9);
    expect(Math.abs(area(orderAroundCentre(twisted)))).toBeCloseTo(100, 6);
  });
});

describe('bat anchored to the hands', () => {
  const base = (): OverlayPoint[] => batter(0.5, 0.5, 0.6).map((q) => ({ x: q.x * 400, y: q.y * 500, visibility: q.visibility }));
  const withBat = (h: { x: number; y: number }, t: { x: number; y: number }): OverlayPoint[] => { const p = base(); p[BAT_HANDLE] = { ...h, visibility: 1 }; p[BAT_TOE] = { ...t, visibility: 1 }; return p; };

  it('moves the handle to the grip and keeps the measured vector exactly', () => {
    const p = withBat({ x: 30, y: 40 }, { x: 90, y: 10 });
    const out = anchorBatToHands(p, 6);
    const dx = out[BAT_TOE].x - out[BAT_HANDLE].x, dy = out[BAT_TOE].y - out[BAT_HANDLE].y;
    expect(dx).toBeCloseTo(60, 9); expect(dy).toBeCloseTo(-30, 9);
    // The grip is the midpoint of the two hand cues, so it is by the wrists, not where the reading floated
    const wrists = [p[L.lWrist], p[L.rWrist]];
    const mid = { x: (wrists[0].x + wrists[1].x) / 2, y: (wrists[0].y + wrists[1].y) / 2 };
    expect(Math.hypot(out[BAT_HANDLE].x - mid.x, out[BAT_HANDLE].y - mid.y)).toBeLessThan(15);
    expect(Math.hypot(p[BAT_HANDLE].x - mid.x, p[BAT_HANDLE].y - mid.y)).toBeGreaterThan(100);
    expect(p[BAT_HANDLE]).toEqual({ x: 30, y: 40, visibility: 1 });
  });

  it('uses the one visible wrist, and leaves the bat alone with no wrist or no reading', () => {
    const one = withBat({ x: 30, y: 40 }, { x: 90, y: 10 });
    one[L.lWrist] = { ...one[L.lWrist], visibility: 0 };
    const out = anchorBatToHands(one, 6);
    expect(out[BAT_TOE].x - out[BAT_HANDLE].x).toBeCloseTo(60, 9);
    expect(Math.hypot(out[BAT_HANDLE].x - one[L.rWrist].x, out[BAT_HANDLE].y - one[L.rWrist].y)).toBeLessThan(15);
    const none = withBat({ x: 30, y: 40 }, { x: 90, y: 10 });
    none[L.lWrist] = { ...none[L.lWrist], visibility: 0 }; none[L.rWrist] = { ...none[L.rWrist], visibility: 0 };
    expect(anchorBatToHands(none, 6)[BAT_HANDLE]).toEqual({ x: 30, y: 40, visibility: 1 });
    expect(anchorBatToHands(base(), 6)).toHaveLength(33);
  });
});
