/**
 * Local diagnostic for the far-distance key frame. Skipped unless FAR_LANDMARKS points at a landmark file written
 * on your own machine from a test clip (JSON: { frames: Landmark[][], times: number[], width, height, hand? }).
 * The file stays local: .local-fixtures/ is gitignored and nothing here reads or writes a clip.
 *
 *   FAR_LANDMARKS=.local-fixtures/img1010.json npx jest src/__tests__/far-keyframe.diagnostic.test.ts
 */
import { readFileSync } from 'fs';
import { findContact } from '@/lib/analysis/pose-metrics';

const file = process.env.FAR_LANDMARKS;
const run = file ? describe : describe.skip;

run('far key frame diagnostic', () => {
  it('prints where the contact is picked and what the wrist looked like around it', () => {
    const data = JSON.parse(readFileSync(file as string, 'utf8'));
    const hand = data.hand === 'left' ? 'left' : 'right';
    const wristIndex = hand === 'right' ? 16 : 15;
    const pick = findContact(data.frames, hand, data.width, data.height, data.times);
    const rows = data.frames.map((lm: { x: number; y: number; visibility?: number }[], i: number) => {
      const w = lm[wristIndex];
      return `${i}\tt=${Number(data.times[i]).toFixed(2)}\twrist vis=${(w?.visibility ?? 0).toFixed(2)}\ty=${Math.round((w?.y ?? 0) * data.height)}`;
    });
    console.log(`findContact: frame ${pick.frame} (t=${Number(data.times[pick.frame]).toFixed(2)}s), confidence ${pick.confidence}\n${rows.join('\n')}`);
    const chosen = data.frames[pick.frame]?.[wristIndex];
    expect(chosen === undefined || (chosen.visibility ?? 0) >= 0.3).toBe(true);
  });
});
