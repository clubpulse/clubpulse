import { figureSequence } from '@/lib/replay/figure';
import { playbackSeconds, pose33Clip, pose33Source, FALLBACK_FRAME_SECONDS, type MotionClip, type MotionSource } from '@/lib/replay/motion-source';
import { replayData } from '@/dev-preview/fixtures';
import type { P3 } from '@/lib/replay/ground';

const legacySeconds = (span: [number, number] | null, n: number) => Math.min(8, Math.max(2, (span ? span[1] - span[0] : n * 0.16) * 2));

describe('pose33 motion source (the only active source)', () => {
  const clip = pose33Clip(replayData);
  const direct = figureSequence(replayData.world as unknown as P3[][], { world: true, hand: replayData.hand });

  test('joints are exactly what the viewer was given before the abstraction', () => {
    expect(clip.frames.map((f) => f.joints)).toEqual(direct);
    expect(clip.frames).toHaveLength(direct.length);
    expect(clip.hand).toBe(replayData.hand);
  });
  test('playback length matches the previous formula with and without a span', () => {
    expect(playbackSeconds(clip)).toBe(legacySeconds(replayData.span, direct.length));
    const noSpan = pose33Clip({ ...replayData, span: null });
    expect(playbackSeconds(noSpan)).toBe(legacySeconds(null, direct.length));
    const spanned = pose33Clip({ ...replayData, span: [1, 3.4] });
    expect(playbackSeconds(spanned)).toBe(legacySeconds([1, 3.4], direct.length));
    expect(FALLBACK_FRAME_SECONDS).toBe(0.16);
  });
  test('timestamps start at zero, rise strictly and end at the duration', () => {
    expect(clip.frames[0].t).toBe(0);
    for (let i = 1; i < clip.frames.length; i++) expect(clip.frames[i].t).toBeGreaterThan(clip.frames[i - 1].t);
    expect(Math.abs(clip.frames[clip.frames.length - 1].t - clip.duration)).toBeLessThan(1e-9);
  });
  test('only positions are claimed: no rotations, root, shape or interpolated flags', () => {
    for (const f of clip.frames) { expect(f.rotations).toBeUndefined(); expect(f.root).toBeUndefined(); expect(f.interpolated).toBeUndefined(); }
    expect(clip.bodyShape).toBeUndefined();
    expect(clip.limitations.length).toBeGreaterThan(0);
  });
  test('the player frame holds: feet on the ground', () => {
    for (const f of clip.frames) expect(Math.min(...[27, 28, 29, 30, 31, 32].map((i) => f.joints[i].y))).toBeCloseTo(0, 9);
  });
  test('building does not change the stored world points', () => {
    const before = JSON.stringify(replayData.world); pose33Clip(replayData);
    expect(JSON.stringify(replayData.world)).toBe(before);
  });
  test('an empty clip is an empty playback', () => {
    const e = pose33Clip({ world: [], hand: 'right', span: null });
    expect(e.frames).toEqual([]);
  });
});

describe('the contract is source-independent', () => {
  // An independently written synthetic source, not derived from any reconstruction output.
  const synthetic: MotionSource<{ n: number }> = {
    id: 'synthetic',
    build: ({ n }): MotionClip => ({
      source: { id: 'synthetic', label: 'Synthetic test source' }, layout: 'pose33', hand: 'left', duration: (n - 1) / 30, fps: 30,
      frames: Array.from({ length: n }, (_, i) => ({ t: i / 30, joints: Array.from({ length: 33 }, () => ({ x: 0, y: 1, z: 0 })), interpolated: i % 2 === 1, rotations: undefined })),
      limitations: ['Synthetic.'],
    }),
  };
  test('another source satisfies the same shape and the same timing rule', () => {
    const c = synthetic.build({ n: 91 });
    expect(c.frames).toHaveLength(91);
    expect(playbackSeconds(c)).toBe(Math.min(8, Math.max(2, c.duration * 2)));
    expect(c.frames.filter((f) => f.interpolated)).toHaveLength(45);
    expect(pose33Source.id).not.toBe(synthetic.id);
  });
});
