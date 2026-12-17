import { readFileSync } from 'fs';
import { join } from 'path';
import { L, type Landmark } from '@/lib/analysis/pose-metrics';
import { autoDetectClip, detectHand, detectMode, otherHand, otherMode } from '@/lib/analysis/clip-auto';

const W = 1000;
const H = 1000;

/** A 33-point frame with only the shoulders and wrists placed (x, y as a share of the frame). Shoulder width is 0.1. */
function frame(lw: [number, number], rw: [number, number]): Landmark[] {
  const f: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.9 }));
  f[L.lShoulder] = { x: 0.55, y: 0.4, visibility: 0.9 };
  f[L.rShoulder] = { x: 0.45, y: 0.4, visibility: 0.9 };
  f[L.lWrist] = { x: lw[0], y: lw[1], visibility: 0.9 };
  f[L.rWrist] = { x: rw[0], y: rw[1], visibility: 0.9 };
  return f;
}
const clip = (n: number, make: (i: number) => Landmark[]) => Array.from({ length: n }, (_, i) => make(i));

/** Hands together on the bat. A right-hander's top hand is the left, so the left wrist is the higher one. */
const batter = (hand: 'right' | 'left') => clip(30, (i) => {
  const swing = Math.sin(i / 4) * 0.02;
  return hand === 'right' ? frame([0.52, 0.5 + swing], [0.5, 0.58 + swing]) : frame([0.5, 0.58 + swing], [0.52, 0.5 + swing]);
});
/** A bowler: the bowling arm circles overhead while the other arm stays out in front. */
const bowler = (arm: 'right' | 'left') => clip(30, (i) => {
  const up = i >= 10 && i < 20;
  const high: [number, number] = [arm === 'right' ? 0.46 : 0.54, up ? 0.15 : 0.55];
  const front: [number, number] = [arm === 'right' ? 0.62 : 0.38, 0.45];
  return arm === 'right' ? frame(front, high) : frame(high, front);
});

describe('auto discipline', () => {
  it('reads a two-handed bat swing as batting, either hand', () => {
    expect(detectMode(batter('right'), W, H)).toBe('batting');
    expect(detectMode(batter('left'), W, H)).toBe('batting');
  });
  it('reads an overhead arm with the hands apart as bowling, either arm', () => {
    expect(detectMode(bowler('right'), W, H)).toBe('bowling');
    expect(detectMode(bowler('left'), W, H)).toBe('bowling');
  });
  it('does not guess from too few readable frames', () => {
    expect(detectMode(batter('right').slice(0, 4), W, H)).toBeNull();
    expect(detectMode([], W, H)).toBeNull();
  });
  it('does not guess when nothing in the clip is clear', () => {
    const idle = clip(30, () => frame([0.62, 0.55], [0.38, 0.55]));
    expect(detectMode(idle, W, H)).toBeNull();
  });
});

describe('auto handedness', () => {
  it('bowling: the arm that goes highest is the bowling arm', () => {
    expect(detectHand(bowler('right'), W, H, 'bowling')).toBe('right');
    expect(detectHand(bowler('left'), W, H, 'bowling')).toBe('left');
  });
  it('batting: the lead (top) hand tells right-handed from left-handed', () => {
    expect(detectHand(batter('right'), W, H, 'batting')).toBe('right');
    expect(detectHand(batter('left'), W, H, 'batting')).toBe('left');
  });
  it('is unsure when the two sides are level', () => {
    const level = clip(30, () => frame([0.52, 0.5], [0.5, 0.5]));
    expect(detectHand(level, W, H, 'batting')).toBeNull();
    const both = clip(30, (i) => frame([0.46, i > 10 && i < 20 ? 0.15 : 0.55], [0.54, i > 10 && i < 20 ? 0.15 : 0.55]));
    expect(detectHand(both, W, H, 'bowling')).toBeNull();
  });
});

describe('autoDetectClip', () => {
  const profile = { mode: 'bowling' as const, hand: 'right' as const };
  it('uses the clip, whatever the saved choice was', () => {
    expect(autoDetectClip(batter('left'), W, H, profile)).toEqual({ mode: 'batting', modeSource: 'auto', hand: 'left', handSource: 'auto' });
    expect(autoDetectClip(bowler('left'), W, H, { mode: 'batting', hand: 'right' })).toEqual({ mode: 'bowling', modeSource: 'auto', hand: 'left', handSource: 'auto' });
  });
  it('falls back to the saved profile when the frames are unclear', () => {
    const idle = clip(30, () => frame([0.62, 0.55], [0.38, 0.55]));
    expect(autoDetectClip(idle, W, H, { mode: 'batting', hand: 'left' })).toEqual({ mode: 'batting', modeSource: 'profile', hand: 'left', handSource: 'profile' });
  });
  it('gives the same answer for the same frames every time', () => {
    const first = JSON.stringify(autoDetectClip(batter('right'), W, H, profile));
    for (let i = 0; i < 10; i++) expect(JSON.stringify(autoDetectClip(batter('right'), W, H, profile))).toBe(first);
  });
  it('flips', () => {
    expect(otherMode('batting')).toBe('bowling');
    expect(otherHand('left')).toBe('right');
  });
});

describe('AnalyseClient wiring', () => {
  const src = readFileSync(join(__dirname, '../components/analyse/AnalyseClient.tsx'), 'utf8');
  it('runs the auto read on an upload and shows what it found with a one-tap Not right?', () => {
    expect(src).toContain('autoDetectClip(');
    expect(src).toContain('modeLabel(');
    expect(src).toContain('handLabel(');
    expect(src).toContain('Not right?');
    expect(src).toContain('flipView(view)');
  });
});
