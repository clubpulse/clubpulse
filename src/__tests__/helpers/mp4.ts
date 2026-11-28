// Builds the timing parts of an MP4 file for tests: a `moov` box with a video track whose frame
// lengths are listed in `stts`, and optionally Android-style metadata naming the recording rate.

const bytes = (...parts: (number[] | Uint8Array)[]) => Uint8Array.from(parts.flatMap((p) => Array.from(p)));
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const text = (s: string) => Array.from(s).map((c) => c.charCodeAt(0));

export function box(type: string, ...payload: (number[] | Uint8Array)[]): Uint8Array {
  const body = bytes(...payload);
  return bytes(u32(8 + body.length), text(type), body);
}

const fullBox = (type: string, ...payload: (number[] | Uint8Array)[]) => box(type, [0, 0, 0, 0], ...payload);

function floatBytes(value: number): number[] {
  const view = new DataView(new ArrayBuffer(4));
  view.setFloat32(0, value);
  return Array.from(new Uint8Array(view.buffer));
}

/** Frame lengths as [how many frames, ticks each] */
export type FrameRuns = [number, number][];

function videoTrack(timescale: number, runs: FrameRuns): Uint8Array {
  const total = runs.reduce((sum, [count, delta]) => sum + count * delta, 0);
  const mdhd = fullBox('mdhd', u32(0), u32(0), u32(timescale), u32(total), [0, 0], [0, 0]);
  const hdlr = fullBox('hdlr', u32(0), text('vide'), new Array(12).fill(0), [0]);
  const stts = fullBox('stts', u32(runs.length), ...runs.flatMap(([count, delta]) => [u32(count), u32(delta)]));
  return box('trak', box('mdia', mdhd, hdlr, box('minf', box('stbl', stts))));
}

/** The metadata Android phones write for slow-motion: key 'com.android.capture.fps' with a float value */
function captureFpsMeta(fps: number): Uint8Array {
  const name = text('com.android.capture.fps');
  const keys = fullBox('keys', u32(1), u32(8 + name.length), text('mdta'), name);
  const item = box(String.fromCharCode(0, 0, 0, 1), box('data', u32(23), u32(0), floatBytes(fps)));
  return fullBox('meta', box('hdlr', [0, 0, 0, 0], u32(0), text('mdta'), new Array(12).fill(0), [0]), keys, box('ilst', item));
}

export function moov(options: { timescale: number; runs: FrameRuns; captureFps?: number; audioFirst?: boolean }): Uint8Array {
  const audio = box('trak', box('mdia', fullBox('mdhd', u32(0), u32(0), u32(44100), u32(44100), [0, 0], [0, 0]), fullBox('hdlr', u32(0), text('soun'), new Array(12).fill(0), [0])));
  const parts = [videoTrack(options.timescale, options.runs)];
  if (options.audioFirst) parts.unshift(audio);
  if (options.captureFps) parts.push(captureFpsMeta(options.captureFps));
  return box('moov', ...parts);
}

/** A clip whose metadata sits after the picture data, which is how iPhones write them */
export function mp4File(options: Parameters<typeof moov>[0], mediaBytes = 4096): Blob {
  const ftyp = box('ftyp', text('isom'), u32(0), text('isom'));
  const mdat = box('mdat', new Array(mediaBytes).fill(7));
  return new Blob([ftyp, mdat, moov(options)] as BlobPart[]);
}

/** Runs for a clip of `seconds` at a steady rate */
export function steady(fps: number, seconds: number, timescale = 24000): { timescale: number; runs: FrameRuns } {
  return { timescale, runs: [[Math.round(fps * seconds), Math.round(timescale / fps)]] };
}
