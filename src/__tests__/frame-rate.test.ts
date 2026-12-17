import { batBlurNote, displayFps, frameRateFromMoov, LOW_BAT_FPS, readFileFrameRate } from '@/lib/analysis/frame-rate';

const be32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const box = (type: string, ...parts: number[][]) => {
  const body = parts.flat();
  return [...be32(8 + body.length), ...ascii(type), ...body];
};

/** A minimal moov with one video track (and optionally an audio track first) */
function moov(opts: { timescale: number; entries: [number, number][]; audioFirst?: boolean }) {
  const mdhd = box('mdhd', [0, 0, 0, 0], be32(0), be32(0), be32(opts.timescale), be32(0), [0, 0, 0, 0]);
  const hdlr = (kind: string) => box('hdlr', [0, 0, 0, 0], be32(0), ascii(kind), new Array(12).fill(0));
  const stts = box('stts', [0, 0, 0, 0], be32(opts.entries.length), ...opts.entries.map(([c, d]) => [...be32(c), ...be32(d)]));
  const trak = (kind: string, entries: [number, number][]) =>
    box('trak', box('mdia', mdhd, hdlr(kind), box('minf', box('stbl', box('stts', [0, 0, 0, 0], be32(entries.length), ...entries.map(([c, d]) => [...be32(c), ...be32(d)]))))));
  void stts;
  const tracks = [trak('vide', opts.entries)];
  if (opts.audioFirst) tracks.unshift(trak('soun', [[4000, 1024]]));
  return new Uint8Array(box('moov', ...tracks));
}

describe('frame rate from the file index', () => {
  it('reads 30, 60 and 240 fps', () => {
    expect(frameRateFromMoov(moov({ timescale: 600, entries: [[300, 20]] }))).toBeCloseTo(30, 5);
    expect(frameRateFromMoov(moov({ timescale: 600, entries: [[600, 10]] }))).toBeCloseTo(60, 5);
    expect(frameRateFromMoov(moov({ timescale: 24000, entries: [[2400, 100]] }))).toBeCloseTo(240, 5);
  });
  it('averages several stts runs and reads the video track, not the audio track', () => {
    const fps = frameRateFromMoov(moov({ timescale: 600, entries: [[100, 20], [100, 10]], audioFirst: true }));
    expect(fps).toBeCloseTo(200 / (3000 / 600), 5);
  });
  it('gives null for rubbish and for a file with no frames', () => {
    expect(frameRateFromMoov(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(frameRateFromMoov(moov({ timescale: 600, entries: [] }))).toBeNull();
  });
  it('finds the moov box after ftyp and a large mdat, and gives null for a non-MP4', async () => {
    const file = new Blob([new Uint8Array(box('ftyp', ascii('qt  '))), new Uint8Array(box('mdat', new Array(5000).fill(7))), moov({ timescale: 600, entries: [[600, 10]] })]);
    expect(await readFileFrameRate(file)).toBeCloseTo(60, 5);
    expect(await readFileFrameRate(new Blob([new Uint8Array(200).fill(9)]))).toBeNull();
    expect(await readFileFrameRate(new Blob([]))).toBeNull();
  });
  it('rounds for display', () => {
    expect(displayFps(29.97)).toBe(30);
    expect(displayFps(59.94)).toBe(60);
  });
});

describe('the bat blur line', () => {
  const notClear = { key: 'batSwingPlane', clearReason: 'bat' };
  it('shows one calm line below 50 fps when the bat was not clear', () => {
    expect(batBlurNote(30, notClear)).toBe('Filmed at 30 fps, so the bat may blur. Film at 60 fps or in slow-mo next time for a bat angle.');
    expect(batBlurNote(29.97, notClear)).toMatch(/Filmed at 30 fps/);
    expect(batBlurNote(49.9, notClear)).toMatch(/Filmed at 50 fps/);
  });
  it('shows nothing at 50 fps or more, with an unknown rate, or when the bat was read or another measure is set aside', () => {
    expect(LOW_BAT_FPS).toBe(50);
    expect(batBlurNote(50, notClear)).toBeNull();
    expect(batBlurNote(59.94, notClear)).toBeNull();
    expect(batBlurNote(240, notClear)).toBeNull();
    expect(batBlurNote(null, notClear)).toBeNull();
    expect(batBlurNote(30, { key: 'batSwingPlane' })).toBeNull();
    expect(batBlurNote(30, { key: 'shoulderLevel', clearReason: 'bat' })).toBeNull();
    expect(batBlurNote(30, { key: 'batSwingPlane', clearReason: 'blur' })).toBeNull();
  });
});

describe('already-slowed clips and the phone', () => {
  const { preSlowedFromMoov, PRE_SLOWED_NOTE } = require('@/lib/analysis/frame-rate'); // eslint-disable-line @typescript-eslint/no-require-imports
  const { filmTips, platformFromUserAgent } = require('@/lib/analysis/film-guide'); // eslint-disable-line @typescript-eslint/no-require-imports
  /** moov > meta(keys, ilst) carrying com.android.capture.fps as a float32 */
  const withCaptureFps = (value: number, timescale = 600, delta = 20) => {
    const name = ascii('com.android.capture.fps');
    const keys = box('keys', [0, 0, 0, 0], be32(1), be32(8 + name.length), ascii('mdta'), name);
    const f = new DataView(new ArrayBuffer(4)); f.setFloat32(0, value);
    const data = box('data', be32(23), be32(0), [...new Uint8Array(f.buffer)]);
    const item = [...be32(8 + data.length), ...be32(1), ...data];
    const ilst = box('ilst', item);
    const meta = box('meta', [0, 0, 0, 0], keys, ilst);
    const vid = [...moov({ timescale, entries: [[300, delta]] })];
    // splice the meta box into the moov
    const inner = vid.slice(8);
    return new Uint8Array(box('moov', inner, meta));
  };
  it('flags a 30 fps file whose capture rate was 120', () => {
    const m = withCaptureFps(120);
    expect(preSlowedFromMoov(m, frameRateFromMoov(m))).toBe(true);
  });
  it('does not flag a file captured at its own rate', () => {
    const m = withCaptureFps(30);
    expect(preSlowedFromMoov(m, frameRateFromMoov(m))).toBe(false);
    expect(preSlowedFromMoov(moov({ timescale: 600, entries: [[300, 20]] }), 30)).toBe(false);
  });
  it('flags a slow-motion marker on a 30 fps file but never a high container rate (iPhone slow-mo)', () => {
    const marked = new Uint8Array(box('moov', [...moov({ timescale: 600, entries: [[300, 20]] })].slice(8), box('udta', ascii('Slow_Motion_Video'))));
    expect(preSlowedFromMoov(marked, 30)).toBe(true);
    expect(preSlowedFromMoov(marked, 240)).toBe(false);
    expect(PRE_SLOWED_NOTE).toBe('This looks like a slow-motion clip. For accurate timing, film at 60 fps normal speed.');
  });
  const containerOf = (fps: number) => frameRateFromMoov(moov({ timescale: 600, entries: [[300, Math.round(600 / fps)]] }));
  it('does not flag capture 30 with a container of 18 fps (variable frame rate in dim light)', () => {
    const m = withCaptureFps(30, 600, Math.round(600 / 18));
    expect(frameRateFromMoov(m)).toBeCloseTo(18, 0);
    expect(preSlowedFromMoov(m, frameRateFromMoov(m))).toBe(false);
  });
  it('flags capture 240 with a container of 30 fps', () => {
    const m = withCaptureFps(240);
    expect(preSlowedFromMoov(m, frameRateFromMoov(m))).toBe(true);
  });
  it('does not flag capture 60 with a container of 60 fps', () => {
    const m = withCaptureFps(60, 600, 10);
    expect(preSlowedFromMoov(m, containerOf(60))).toBe(false);
  });
  it('does not flag an iPhone-style 120 fps container with no tag', () => {
    const m = moov({ timescale: 600, entries: [[300, 5]] });
    expect(preSlowedFromMoov(m, frameRateFromMoov(m))).toBe(false);
  });
  it('does not flag a slow-motion word that sits only in a codec (stsd) box', () => {
    const base = [...moov({ timescale: 600, entries: [[300, 20]] })].slice(8);
    const stsd = box('trak', box('mdia', box('minf', box('stbl', box('stsd', [0, 0, 0, 0], be32(1), box('avc1', ascii('slomo')))))));
    expect(preSlowedFromMoov(new Uint8Array(box('moov', base, stsd)), 30)).toBe(false);
  });
  it('flags a slow-motion marker in udta at a 30 fps container', () => {
    const marked = new Uint8Array(box('moov', [...moov({ timescale: 600, entries: [[300, 20]] })].slice(8), box('udta', ascii('slomo'))));
    expect(preSlowedFromMoov(marked, 30)).toBe(true);
  });
  it('gives every phone the same Recommended settings block and keeps light and view the same', () => {
    expect(platformFromUserAgent('Mozilla/5.0 (Linux; Android 14; Pixel 8)')).toBe('android');
    expect(platformFromUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)')).toBe('ios');
    expect(platformFromUserAgent('Mozilla/5.0 (Macintosh)')).toBe('other');
    for (const platform of ['android', 'ios', 'other'] as const) {
      const [speed] = filmTips(platform);
      expect(speed.label).toBe('Recommended settings');
      expect(speed.text).toBe('4K at 60 fps, keep the whole player in frame.');
      expect(speed.hints).toEqual([
        'iPhone: Settings > Camera > Record Video > 4K at 60 fps.',
        'Android: Camera > Video > 4K at 60 fps.',
      ]);
      expect(JSON.stringify(filmTips(platform))).not.toMatch(/120 fps|slow-mo/i);
    }
    expect(filmTips('android')).toEqual(filmTips('ios'));
    expect(filmTips('ios').slice(1).map((tip: { text: string }) => tip.text)).toEqual(['Film in good light.', 'Pulls, hooks and cuts: film side-on. Drives: front-on.']);
  });
});
