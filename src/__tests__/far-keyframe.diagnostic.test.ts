/**
 * Local diagnostic for the far-distance key frame. Skipped unless FAR_LANDMARKS points at a landmark file written
 * on your own machine from a test clip. JSON: { frames, times, width, height, hand ('right'|'left'), shot, view,
 * panTimes?, farPlayerPx? }. It runs the same path as the page (analyseDetailed, which resamples the clip first),
 * so the key frame it prints is the one the page shows. The file stays local: .local-fixtures/ is gitignored.
 *
 *   FAR_LANDMARKS=.local-fixtures/img1010.json npx jest src/__tests__/far-keyframe.diagnostic.test.ts
 */
import { readFileSync } from 'fs';
import { analyseDetailed, lastContactTrace } from '@/lib/analysis/pose-metrics';

const file = process.env.FAR_LANDMARKS;
const run = file ? describe : describe.skip;

run('far key frame diagnostic', () => {
  it('prints the key frame the page would pick and the wrist around it', () => {
    const data = JSON.parse(readFileSync(file as string, 'utf8'));
    const hand = data.hand === 'left' ? 'left' : 'right';
    const wristIndex = hand === 'right' ? 16 : 15;
    const out = analyseDetailed(data.frames, 'batting', hand, data.width, data.height, data.shot, data.view ?? 'side', data.times, {
      farPlayerPx: data.farPlayerPx, panTimes: data.panTimes,
    });
    const rows = data.frames.map((lm: { y: number; visibility?: number }[], i: number) => {
      const w = lm[wristIndex];
      return `${i}\tt=${Number(data.times[i]).toFixed(2)}\twrist vis=${(w?.visibility ?? 0).toFixed(2)}\ty=${Math.round((w?.y ?? 0) * data.height)}`;
    });
    const key = out.ok ? out.analysis.keyFrame : -1;
    console.log(`hand ${hand}, shot ${data.shot}, ok ${out.ok}, key frame ${key} (t=${Number(data.times[key]).toFixed(2)}s)\n${rows.join('\n')}`);
    console.log(`findContact trace: ${JSON.stringify(lastContactTrace)}`);
    expect(out.ok).toBe(true);
  });
});
