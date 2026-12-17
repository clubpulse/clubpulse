import { PAN_HOLD, blankPanned, panFrames } from '@/lib/analysis/far-pipeline';
import { displayFramesOf } from '@/lib/analysis/display-frames';
import { paintOverlay, smoothOverlayFrame } from '@/lib/analysis/pose-overlay';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Landmark } from '@/lib/analysis/pose-metrics';

const pose = (shift: number): Landmark[] => Array.from({ length: 33 }, (_, i) => ({ x: 0.4 + (i % 5) * 0.03 + shift, y: 0.2 + Math.floor(i / 5) * 0.08, z: 0, visibility: 0.95 }));
// Boxes are in source pixels
const box = (cx: number, h: number) => ({ x: (cx - h / 4) * 1000, y: 200, w: (h / 2) * 1000, h: h * 1000 });

// A clean far read at 10 samples a second; the camera zooms in over the middle of the clip
const times = Array.from({ length: 40 }, (_, i) => i / 10);
const frames = times.map((_, i) => pose(i * 0.001));
const bodies = times.map((_, i) => (i < 12 ? box(0.5, 0.2) : i < 20 ? box(0.5 + (i - 11) * 0.06, 0.2 + (i - 11) * 0.03) : box(0.95, 0.45)));

describe('far zoom-in display frames', () => {
  const pan = panFrames(bodies, times);
  const scoring = blankPanned(frames, times, pan);

  it('the zoom is flagged as a pan, so the scoring copy is blanked through it and the hold', () => {
    expect(pan.some(Boolean)).toBe(true);
    const first = pan.indexOf(true), last = pan.lastIndexOf(true);
    expect(scoring[first].every((p) => p.visibility === 0)).toBe(true);
    const held = times.findIndex((t, i) => i > last && t - times[last] > PAN_HOLD);
    expect(scoring[last + 1].every((p) => p.visibility === 0)).toBe(true);
    expect(held === -1 || scoring[held].every((p) => p.visibility !== 0)).toBe(true);
  });

  it('the display copy keeps the real measured landmarks through the zoom and the hold', () => {
    const data = { frames: scoring, display: frames };
    const shown = displayFramesOf(data);
    expect(shown).toBe(frames);
    for (let i = 0; i < shown.length; i++) expect(shown[i].every((p) => (p.visibility ?? 0) >= 0.5)).toBe(true);
  });

  it('blanking never changes its input, and the scoring frames match today', () => {
    expect(frames.every((f) => f.every((p) => p.visibility === 0.95))).toBe(true);
    const again = blankPanned(frames, times, pan);
    expect(JSON.stringify(again)).toBe(JSON.stringify(scoring));
    // Unflagged frames are the very same objects, blanked ones keep their positions with visibility 0
    const calm = pan.findIndex((p, i) => !p && times[i] - (times[pan.indexOf(true)] ?? 0) < -0.6);
    expect(scoring[calm]).toBe(frames[calm]);
    const blankedIndex = pan.indexOf(true);
    expect(scoring[blankedIndex].map((p) => [p.x, p.y])).toEqual(frames[blankedIndex].map((p) => [p.x, p.y]));
  });

  it('falls back to the scoring frames with no display copy, or one out of step', () => {
    expect(displayFramesOf({ frames: scoring })).toBe(scoring);
    expect(displayFramesOf({ frames: scoring, display: frames.slice(1) })).toBe(scoring);
  });

  it('the skeleton panel paints from the display copy, and stays empty from the blanked one', () => {
    const at = pan.indexOf(true);
    const count = (set: Landmark[][]) => {
      let strokes = 0;
      const ctx = new Proxy({}, { get: (_t, prop) => (prop === 'canvas' ? { width: 400, height: 600 } : () => { if (prop === 'stroke' || prop === 'fill') strokes++; return ctx; }), set: () => true }) as unknown as CanvasRenderingContext2D;
      const lm = smoothOverlayFrame(set, at, times).map((p) => ({ x: p.x * 400, y: p.y * 600, visibility: p.visibility }));
      paintOverlay(ctx, lm, { mode: 'batting', hand: 'right', scale: 1, headCap: 22, panel: true });
      return strokes;
    };
    expect(count(frames)).toBeGreaterThan(0);
    expect(count(scoring)).toBe(0);
  });
});

describe('single-shot replay object', () => {
  it('carries display into displayFramesOf, as the replay of a single uploaded clip is built', () => {
    const scoring = frames.map((f) => f.map((p) => ({ ...p, visibility: 0 })));
    const recording = { frames: scoring, display: frames, times };
    const replay = { frames: recording.frames, display: recording.display, times: recording.times };
    expect(displayFramesOf(replay)).toBe(frames);
  });

  it('every replayRef assignment in AnalyseClient passes display along', () => {
    const src = readFileSync(join(process.cwd(), 'src/components/analyse/AnalyseClient.tsx'), 'utf8');
    const built = src.split('\n').filter((line) => /replayRef\.current = (fromFile \? )?\{/.test(line));
    expect(built.length).toBe(2);
    for (const line of built) expect(line).toContain('display: recording.display');
  });
});
