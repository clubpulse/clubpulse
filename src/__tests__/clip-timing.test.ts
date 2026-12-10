import { describeFpsLine, describeFrameRate, estimateFps, frameStartTimes, parseMoov, readMp4Timing, windowTimingTrust } from '@/lib/analysis/clip-timing';
import { moov, mp4File, steady } from './helpers/mp4';

describe('reading timing from an MP4 file', () => {
  it('reads the frame count, length and rate of a steady clip', () => {
    const timing = parseMoov(moov({ ...steady(60, 5) }));
    expect(timing).not.toBeNull();
    expect(timing!.sampleCount).toBe(300);
    expect(timing!.durationSeconds).toBeCloseTo(5, 3);
    expect(timing!.captureFps).toBeNull();
    expect(describeFrameRate({ frameTimes: frameStartTimes(timing!), frameTimesFrom: 'container', captureFps: null, override: null }).fps).toBe(60);
  });

  it('skips an audio track that comes first', () => {
    const timing = parseMoov(moov({ ...steady(120, 2), audioFirst: true }));
    expect(timing!.sampleCount).toBe(240);
  });

  it('finds the metadata at the end of a file without reading the picture data', async () => {
    const timing = await readMp4Timing(mp4File({ ...steady(240, 1) }, 200_000));
    expect(timing!.sampleCount).toBe(240);
  });

  it('gives nothing for a file that is not an MP4', async () => {
    expect(await readMp4Timing(new Blob(['not a video at all, just some text']))).toBeNull();
    expect(await readMp4Timing(new Blob([]))).toBeNull();
    expect(parseMoov(new Uint8Array([1, 2, 3]))).toBeNull();
  });

  it('turns frame lengths into frame start times, keeping uneven spacing', () => {
    const times = frameStartTimes(parseMoov(moov({ timescale: 1000, runs: [[2, 10], [1, 30], [2, 10]] }))!);
    [0, 0.01, 0.02, 0.05, 0.06].forEach((expected, i) => expect(times[i]).toBeCloseTo(expected, 9));
    expect(times).toHaveLength(5);
  });

  it('reads the rate a slow-motion clip was recorded at', () => {
    const timing = parseMoov(moov({ ...steady(30, 8), captureFps: 240 }));
    expect(timing!.captureFps).toBeCloseTo(240, 3);
  });
});

describe('describeFrameRate', () => {
  const from = (fps: number, extra: Partial<Parameters<typeof describeFrameRate>[0]> = {}) => {
    const timing = parseMoov(moov({ ...steady(fps, 3) }))!;
    return describeFrameRate({ frameTimes: frameStartTimes(timing), frameTimesFrom: 'container', captureFps: timing.captureFps, override: null, ...extra });
  };

  it('reads 30, 60, 120 and 240 fps from the file', () => {
    for (const fps of [30, 60, 120, 240]) {
      const info = from(fps);
      expect(info.fps).toBe(fps);
      expect(info.playbackFps).toBe(fps);
      expect(info.timeScale).toBe(1);
      expect(info.source).toBe('container');
      expect(info.slowMotion).toBe(false);
    }
  });

  it('trusts 50 fps and above, and says why not below it', () => {
    expect(from(60).trusted).toBe(true);
    expect(from(240).trusted).toBe(true);
    const thirty = from(30);
    expect(thirty.trusted).toBe(false);
    expect(thirty.reasons.join(' ')).toMatch(/only 30 fps/);
  });

  it('snaps 29.97 and 59.94 so they read as the usual rates', () => {
    const ntsc = describeFrameRate({ frameTimes: Array.from({ length: 50 }, (_, i) => (i * 1001) / 30000), frameTimesFrom: 'container', captureFps: null, override: null });
    expect(ntsc.fps).toBe(29.97);
    const ntsc60 = describeFrameRate({ frameTimes: Array.from({ length: 50 }, (_, i) => (i * 1001) / 60000), frameTimesFrom: 'container', captureFps: null, override: null });
    expect(ntsc60.fps).toBe(59.94);
  });

  it('treats a clip stored at 30 but recorded at 240 as slow-motion', () => {
    const timing = parseMoov(moov({ ...steady(30, 8), captureFps: 240 }))!;
    const info = describeFrameRate({ frameTimes: frameStartTimes(timing), frameTimesFrom: 'container', captureFps: timing.captureFps, override: null });
    expect(info.fps).toBe(240);
    expect(info.playbackFps).toBe(30);
    expect(info.timeScale).toBeCloseTo(0.125, 6);
    expect(info.slowMotion).toBe(true);
    expect(info.trusted).toBe(true);
    expect(describeFpsLine(info)).toMatch(/recorded at 240, plays at 30/);
  });

  it('takes the rate the player gives for a slow-motion clip with no metadata', () => {
    const info = from(30, { override: 120 });
    expect(info.fps).toBe(120);
    expect(info.timeScale).toBeCloseTo(0.25, 6);
    expect(info.source).toBe('override');
    // A rate no higher than the playback rate is not slow-motion, so it changes nothing
    expect(from(60, { override: 60 }).timeScale).toBe(1);
  });

  it('ignores a recorded rate that is lower than the playback rate', () => {
    expect(from(60, { captureFps: 30 }).timeScale).toBe(1);
  });

  it('measures the rate from shown frames and ignores a skipped one', () => {
    const times: number[] = [];
    for (let i = 0; i < 60; i++) if (i !== 20 && i !== 21 && i !== 40) times.push(i / 60);
    expect(estimateFps(times)).toBe(60);
    const info = describeFrameRate({ frameTimes: times, frameTimesFrom: 'measured', captureFps: null, override: null });
    expect(info.fps).toBe(60);
    expect(info.source).toBe('measured');
    expect(info.trusted).toBe(true);
  });

  it('assumes 30 fps when there is nothing to go on, and says so', () => {
    const info = describeFrameRate({ frameTimes: null, frameTimesFrom: null, captureFps: null, override: null });
    expect(info.fps).toBe(30);
    expect(info.source).toBe('assumed');
    expect(info.trusted).toBe(false);
    expect(info.reasons.join(' ')).toMatch(/could not be read or measured/);
  });

  it('notices variable frame rate in the file', () => {
    const timing = parseMoov(moov({ timescale: 24000, runs: [[100, 400], [1, 1200], [100, 400]] }))!;
    const info = describeFrameRate({ frameTimes: frameStartTimes(timing), frameTimesFrom: 'container', captureFps: null, override: null });
    expect(info.fps).toBe(60);
    expect(info.variable).toBe(true);
    expect(info.maxGapRatio).toBeCloseTo(3, 1);
    expect(describeFpsLine(info)).toMatch(/variable frame rate/);
  });
});

describe('windowTimingTrust', () => {
  const even = (fps: number, n = 20) => Array.from({ length: n }, (_, i) => i / fps);

  it('adds no doubt for an even 120 fps window', () => {
    const trust = windowTimingTrust(describeFrameRate({ frameTimes: even(120), frameTimesFrom: 'container', captureFps: null, override: null }), even(120));
    expect(trust.trusted).toBe(true);
    expect(trust.extraRelativeError).toBe(0);
  });

  it('widens the range below 50 fps', () => {
    const info = describeFrameRate({ frameTimes: even(30), frameTimesFrom: 'container', captureFps: null, override: null });
    const trust = windowTimingTrust(info, even(30));
    expect(trust.trusted).toBe(false);
    expect(trust.extraRelativeError).toBeGreaterThan(0);
    expect(trust.reasons.join(' ')).toMatch(/only 30 fps/);
  });

  it('widens the range when frames around the release are unevenly spaced', () => {
    const info = describeFrameRate({ frameTimes: even(120), frameTimesFrom: 'container', captureFps: null, override: null });
    const uneven = even(120).map((t, i) => (i >= 8 ? t + 2 / 120 : t));
    const trust = windowTimingTrust(info, uneven);
    expect(trust.trusted).toBe(false);
    expect(trust.reasons.join(' ')).toMatch(/not evenly spaced/);
    expect(trust.extraRelativeError).toBeGreaterThan(0);
  });

  it('widens the range most when the frame rate was only assumed', () => {
    const assumed = describeFrameRate({ frameTimes: null, frameTimesFrom: null, captureFps: null, override: null });
    const thirty = describeFrameRate({ frameTimes: even(30), frameTimesFrom: 'container', captureFps: null, override: null });
    expect(windowTimingTrust(assumed, even(30)).extraRelativeError).toBeGreaterThan(windowTimingTrust(thirty, even(30)).extraRelativeError);
  });
});
