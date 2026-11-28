// What a video says about its own timing, and how far to trust it.
//
// Speed is distance over time, so a wrong frame rate is a wrong speed. Three things go wrong with
// phone video: the frame rate is not what we assumed (60, 120 or 240 instead of 30), the frame
// spacing is not even (variable frame rate), and slow-motion clips are stored to play back at
// 30 fps although they were recorded at 120 or 240. This reads the timing from the MP4 or MOV
// file itself, falls back to timestamps measured while the browser shows frames, and says
// plainly when neither can be trusted.

import type { TimingTrust } from './ball-speed';

/* ── Reading the file ──────────────────────────────────────────────────────── */

export type Mp4Timing = {
  /** Ticks a second in the video track */
  timescale: number;
  durationSeconds: number;
  sampleCount: number;
  /** Frame lengths in order, as runs of equal length, in seconds */
  runs: { count: number; seconds: number }[];
  /** The rate the clip was recorded at, when the phone wrote it down (Android slow-motion does) */
  captureFps: number | null;
};

const u32 = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u64 = (b: Uint8Array, o: number) => u32(b, o) * 4294967296 + u32(b, o + 4);
const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

type Box = { type: string; start: number; end: number; body: number };

function boxes(b: Uint8Array, from: number, to: number): Box[] {
  const out: Box[] = [];
  let o = from;
  while (o + 8 <= to) {
    let size = u32(b, o);
    const type = ascii(b, o + 4, 4);
    let header = 8;
    if (size === 1) {
      if (o + 16 > to) break;
      size = u64(b, o + 8);
      header = 16;
    } else if (size === 0) {
      size = to - o;
    }
    if (size < header || o + size > to) break;
    out.push({ type, start: o, end: o + size, body: o + header });
    o += size;
  }
  return out;
}

const child = (b: Uint8Array, parent: Box, type: string, skip = 0) =>
  boxes(b, parent.body + skip, parent.end).find((box) => box.type === type) ?? null;

function walk(b: Uint8Array, parent: Box, path: string[]): Box | null {
  let current: Box | null = parent;
  for (const step of path) {
    current = current ? child(b, current, step) : null;
    if (!current) return null;
  }
  return current;
}

/** The recording frame rate some phones write into the file's metadata */
function readCaptureFps(b: Uint8Array, moov: Box): number | null {
  const holders: Box[] = [];
  const direct = child(b, moov, 'meta');
  if (direct) holders.push(direct);
  const udta = child(b, moov, 'udta');
  const nested = udta ? child(b, udta, 'meta') : null;
  if (nested) holders.push(nested);

  for (const meta of holders) {
    // `meta` is normally a full box (four bytes of version and flags first); older files are not
    for (const skip of [4, 0]) {
      const inside = boxes(b, meta.body + skip, meta.end);
      const keys = inside.find((box) => box.type === 'keys');
      const ilst = inside.find((box) => box.type === 'ilst');
      if (!keys || !ilst) continue;
      const count = u32(b, keys.body + 4);
      let o = keys.body + 8;
      let index = 0;
      for (let i = 0; i < count && o + 8 <= keys.end; i++) {
        const size = u32(b, o);
        if (size < 8) break;
        if (ascii(b, o + 8, size - 8) === 'com.android.capture.fps') index = i + 1;
        o += size;
      }
      if (!index) continue;
      for (const item of boxes(b, ilst.body, ilst.end)) {
        if (u32(b, item.start + 4) !== index) continue;
        const data = child(b, item, 'data');
        if (!data) continue;
        const kind = u32(b, data.body) & 0xffffff;
        const at = data.body + 8;
        const view = new DataView(b.buffer, b.byteOffset + at, Math.min(8, data.end - at));
        let value: number | null = null;
        if (kind === 23 && data.end - at >= 4) value = view.getFloat32(0);
        else if (kind === 24 && data.end - at >= 8) value = view.getFloat64(0);
        else if (kind === 21 && data.end - at >= 4) value = view.getInt32(0);
        else if (kind === 1) value = Number.parseFloat(ascii(b, at, data.end - at));
        if (value !== null && Number.isFinite(value) && value > 0) return value;
      }
    }
  }
  return null;
}

/** Timing from a whole `moov` box (header included) */
export function parseMoov(buffer: Uint8Array): Mp4Timing | null {
  const top = boxes(buffer, 0, buffer.length).find((box) => box.type === 'moov');
  if (!top) return null;
  for (const trak of boxes(buffer, top.body, top.end).filter((box) => box.type === 'trak')) {
    const mdia = child(buffer, trak, 'mdia');
    if (!mdia) continue;
    const hdlr = child(buffer, mdia, 'hdlr');
    if (!hdlr || ascii(buffer, hdlr.body + 8, 4) !== 'vide') continue;
    const mdhd = child(buffer, mdia, 'mdhd');
    const stts = walk(buffer, mdia, ['minf', 'stbl', 'stts']);
    if (!mdhd || !stts) continue;

    const version = buffer[mdhd.body];
    const timescale = version === 1 ? u32(buffer, mdhd.body + 20) : u32(buffer, mdhd.body + 12);
    if (!timescale) continue;
    const entries = u32(buffer, stts.body + 4);
    const runs: { count: number; seconds: number }[] = [];
    let sampleCount = 0;
    let ticks = 0;
    for (let i = 0; i < entries; i++) {
      const at = stts.body + 8 + i * 8;
      if (at + 8 > stts.end) break;
      const count = u32(buffer, at);
      const delta = u32(buffer, at + 4);
      if (count === 0) continue;
      runs.push({ count, seconds: delta / timescale });
      sampleCount += count;
      ticks += count * delta;
    }
    if (sampleCount < 2) continue;
    return { timescale, durationSeconds: ticks / timescale, sampleCount, runs, captureFps: readCaptureFps(buffer, top) };
  }
  return null;
}

/** Reads only the `moov` box of a file, wherever it sits, without loading the whole clip */
export async function readMp4Timing(file: Blob): Promise<Mp4Timing | null> {
  try {
    let offset = 0;
    for (let i = 0; i < 64 && offset + 8 <= file.size; i++) {
      const head = new Uint8Array(await file.slice(offset, offset + 16).arrayBuffer());
      let size = u32(head, 0);
      const type = ascii(head, 4, 4);
      if (size === 1) size = u64(head, 8);
      else if (size === 0) size = file.size - offset;
      if (size < 8) return null;
      if (type === 'moov') {
        if (size > 64 * 1024 * 1024) return null;
        return parseMoov(new Uint8Array(await file.slice(offset, offset + size).arrayBuffer()));
      }
      offset += size;
    }
  } catch {
    // Not an MP4 or MOV, or not readable: the caller measures instead
  }
  return null;
}

/** Start time of each frame in the clip's own timeline, from the frame lengths */
export function frameStartTimes(timing: Mp4Timing, limit = 60000): number[] {
  const times: number[] = [];
  let t = 0;
  for (const run of timing.runs) {
    for (let i = 0; i < run.count; i++) {
      if (times.length >= limit) return times;
      times.push(t);
      t += run.seconds;
    }
  }
  return times;
}

/* ── Deciding the frame rate ───────────────────────────────────────────────── */

const COMMON_RATES = [24, 25, 29.97, 30, 48, 50, 59.94, 60, 90, 100, 119.88, 120, 144, 180, 240, 480];

function snapRate(fps: number): number {
  let best: number | null = null;
  for (const common of COMMON_RATES) {
    const off = Math.abs(fps - common) / common;
    if (off < 0.02 && (best === null || off < Math.abs(fps - best) / best)) best = common;
  }
  return best ?? Math.round(fps * 100) / 100;
}

const sortedGaps = (times: number[]) => {
  const gaps: number[] = [];
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    if (gap > 1e-5) gaps.push(gap);
  }
  return gaps.sort((a, b) => a - b);
};

/**
 * Frame rate from the times frames were shown. A player that skips a picture makes a gap of two or
 * three frames, never less than one, so the short end of the gaps is the true spacing.
 */
export function estimateFps(times: number[]): number | null {
  const gaps = sortedGaps(times).filter((gap) => gap < 0.2);
  if (gaps.length < 3) return null;
  return snapRate(1 / gaps[Math.floor((gaps.length - 1) * 0.25)]);
}

export type FrameRateSource = 'container' | 'measured' | 'override' | 'assumed';

export type FrameRateInfo = {
  /** Frames a second of real time: what the ball and the camera actually did */
  fps: number;
  /** Frames a second the clip plays at */
  playbackFps: number;
  /** Real seconds per second of the clip's timeline: 1 normally, below 1 for slow-motion */
  timeScale: number;
  source: FrameRateSource;
  slowMotion: boolean;
  /** The largest frame gap against the usual gap, over the whole clip */
  maxGapRatio: number;
  variable: boolean;
  trusted: boolean;
  reasons: string[];
};

export const ASSUMED_FPS = 30;
/** Below this the release window holds too few frames to lean on */
export const MIN_TRUSTED_FPS = 50;

export type FrameRateInput = {
  /** When each frame is shown, in the clip's own timeline, from the file or from the player */
  frameTimes: number[] | null;
  frameTimesFrom: 'container' | 'measured' | null;
  /** The recording rate the file declares, if any */
  captureFps: number | null;
  /** What the player said: set for a slow-motion clip with no metadata */
  override: number | null;
};

export function describeFrameRate(input: FrameRateInput): FrameRateInfo {
  const gaps = input.frameTimes ? sortedGaps(input.frameTimes) : [];
  const haveTimes = gaps.length >= 3;
  let playbackFps = ASSUMED_FPS;
  let source: FrameRateSource = 'assumed';
  let typical = 1 / ASSUMED_FPS;
  let maxGapRatio = 1;
  let variable = false;
  if (haveTimes) {
    // Exact frame lengths: the middle gap. Timestamps seen while playing: the short end, as above.
    typical = input.frameTimesFrom === 'measured' ? gaps[Math.floor((gaps.length - 1) * 0.25)] : gaps[gaps.length >> 1];
    playbackFps = snapRate(1 / typical);
    source = input.frameTimesFrom === 'measured' ? 'measured' : 'container';
    if (input.frameTimesFrom === 'container') {
      maxGapRatio = gaps[gaps.length - 1] / typical;
      variable = maxGapRatio > 1.25 || gaps[Math.floor((gaps.length - 1) * 0.9)] / gaps[Math.floor((gaps.length - 1) * 0.1)] > 1.2;
    }
  }

  // Slow-motion: stored to play at the playback rate, recorded much faster
  let fps = playbackFps;
  if (input.override && input.override > 0) {
    if (input.override > playbackFps * 1.5) {
      fps = input.override;
      source = 'override';
    } else if (!haveTimes) {
      fps = input.override;
      playbackFps = input.override;
      source = 'override';
    }
  } else if (input.captureFps && input.captureFps > playbackFps * 1.5) {
    fps = input.captureFps;
    if (source === 'assumed') source = 'container';
  }
  const slowMotion = fps > playbackFps * 1.5;
  const timeScale = slowMotion ? playbackFps / fps : 1;

  const reasons: string[] = [];
  if (source === 'assumed') reasons.push(`The frame rate could not be read or measured, so ${ASSUMED_FPS} fps was assumed.`);
  if (fps < MIN_TRUSTED_FPS) reasons.push(`The clip is only ${fps} fps, so the release window holds few frames.`);
  return {
    fps,
    playbackFps,
    timeScale,
    source,
    slowMotion,
    maxGapRatio: Math.round(maxGapRatio * 100) / 100,
    variable,
    trusted: reasons.length === 0,
    reasons,
  };
}

/* ── Trust over the release window ─────────────────────────────────────────── */

/** Doubt added to the range, as a share of the speed, for each kind of timing problem */
const DOUBT_LOW_FPS = 0.06;
const DOUBT_UNEVEN = 0.08;
const DOUBT_ASSUMED = 0.1;
/** A gap this many times the usual one means frames were dropped or timed unevenly */
const UNEVEN_GAP_RATIO = 2;
const UNEVEN_JITTER = 0.25;

/**
 * Trust in the timing over the frames actually used for the speed (real seconds, ascending).
 * Variable frame rate only matters where the ball is, so it is judged on this window alone.
 */
export function windowTimingTrust(info: FrameRateInfo, windowTimes: number[]): TimingTrust {
  const reasons = [...info.reasons];
  const doubts: number[] = [];
  if (info.source === 'assumed') doubts.push(DOUBT_ASSUMED);
  if (info.fps < MIN_TRUSTED_FPS) doubts.push(DOUBT_LOW_FPS);

  const gaps = sortedGaps(windowTimes);
  if (gaps.length >= 3) {
    const typical = gaps[gaps.length >> 1];
    const ratio = gaps[gaps.length - 1] / typical;
    const jitter = (gaps[Math.floor((gaps.length - 1) * 0.9)] - gaps[Math.floor((gaps.length - 1) * 0.1)]) / typical;
    if (ratio >= UNEVEN_GAP_RATIO || jitter > UNEVEN_JITTER) {
      reasons.push(`Frames were not evenly spaced around the release (gaps up to ${ratio.toFixed(1)} times the usual).`);
      doubts.push(DOUBT_UNEVEN);
    }
  }
  const extra = Math.min(0.2, Math.hypot(...doubts, 0));
  return { fps: info.fps, trusted: reasons.length === 0, extraRelativeError: Math.round(extra * 1000) / 1000, reasons };
}

/** One-line description of the frame rate, for the result screen */
export function describeFpsLine(info: Pick<FrameRateInfo, 'fps' | 'playbackFps' | 'source' | 'slowMotion' | 'variable'>): string {
  const rate = `${info.fps} fps`;
  const where =
    info.source === 'container' ? 'read from the file' : info.source === 'measured' ? 'measured from the video' : info.source === 'override' ? 'set by you' : 'assumed';
  const slow = info.slowMotion ? ` · slow-motion: recorded at ${info.fps}, plays at ${info.playbackFps}` : '';
  const vfr = info.variable ? ' · variable frame rate' : '';
  return `${rate} (${where})${slow}${vfr}`;
}
