// The clip's real frame rate, read from the file's own index (the MP4 / MOV "stts" table), never guessed.
// It only reads bytes of the file; the video element and the analysis are not touched.

/** Below this the bat can blur too much to measure; the upload is still analysed */
export const LOW_BAT_FPS = 50;

const u32 = (b: Uint8Array, o: number): number => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u64 = (b: Uint8Array, o: number): number => u32(b, o) * 4294967296 + u32(b, o + 4);
const tag = (b: Uint8Array, o: number): string => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

type Box = { type: string; start: number; end: number; body: number };

function boxes(b: Uint8Array, from: number, to: number): Box[] {
  const out: Box[] = [];
  let o = from;
  while (o + 8 <= to) {
    let size = u32(b, o);
    const type = tag(b, o + 4);
    let body = o + 8;
    if (size === 1) { size = u64(b, o + 8); body = o + 16; }
    else if (size === 0) size = to - o;
    if (size < body - o || o + size > to) break;
    out.push({ type, start: o, end: o + size, body });
    o += size;
  }
  return out;
}

function child(b: Uint8Array, parent: Box, type: string): Box | undefined {
  return boxes(b, parent.body, parent.end).find((x) => x.type === type);
}

/** Average frames per second of the first video track in a `moov` box (bytes of the whole box, header included). */
export function frameRateFromMoov(moov: Uint8Array): number | null {
  const top = boxes(moov, 0, moov.length).find((x) => x.type === 'moov');
  if (!top) return null;
  for (const trak of boxes(moov, top.body, top.end).filter((x) => x.type === 'trak')) {
    const mdia = child(moov, trak, 'mdia');
    if (!mdia) continue;
    const hdlr = child(moov, mdia, 'hdlr');
    if (!hdlr || tag(moov, hdlr.body + 8) !== 'vide') continue;
    const mdhd = child(moov, mdia, 'mdhd');
    const minf = child(moov, mdia, 'minf');
    const stbl = minf && child(moov, minf, 'stbl');
    const stts = stbl && child(moov, stbl, 'stts');
    if (!mdhd || !stts) continue;
    const timescale = moov[mdhd.body] === 1 ? u32(moov, mdhd.body + 20) : u32(moov, mdhd.body + 12);
    const entries = u32(moov, stts.body + 4);
    let frames = 0, ticks = 0;
    for (let i = 0; i < entries; i++) {
      const at = stts.body + 8 + i * 8;
      if (at + 8 > stts.end) return null;
      const count = u32(moov, at), delta = u32(moov, at + 4);
      frames += count;
      ticks += count * delta;
    }
    if (timescale === 0 || ticks === 0 || frames < 2) return null;
    return frames / (ticks / timescale);
  }
  return null;
}

/**
 * Whether the file was saved already slowed down (some Android slow-mo files are: the container says 30 fps
 * although the camera ran at 120 or 240). Two signs in the file's own metadata, no guessing from the picture:
 * the Android "capture fps" tag, when it is well above the container's rate; or a slow-motion marker in the
 * metadata of a file whose container rate is 60 fps or less. iPhone slow-mo keeps its high container rate and
 * is never flagged.
 */
export function preSlowedFromMoov(moov: Uint8Array, containerFps: number | null): boolean {
  const top = boxes(moov, 0, moov.length).find((x) => x.type === 'moov');
  if (!top) return false;
  // Android variable frame rate in dim light can drop the container rate to 15-20 fps while the camera still
  // captured 30, so a capture rate only counts as slow-motion when it is itself high (90 fps or more).
  const captured = captureFps(moov, top);
  if (captured != null && containerFps != null && captured >= 90 && captured >= containerFps * 1.5) return true;
  if (containerFps != null && containerFps <= 60 && /slow[_ -]?motion|slowmo|slo[_ -]?mo/.test(metadataText(moov, top))) return true;
  return false;
}

/** The text of the metadata boxes only (moov/udta, moov/meta keys and ilst, trak/udta), never sample tables or codec boxes. */
function metadataText(b: Uint8Array, moov: Box): string {
  const parts: Box[] = [];
  for (const x of boxes(b, moov.body, moov.end)) {
    if (x.type === 'udta') parts.push(x);
    else if (x.type === 'meta') parts.push(...boxes(b, x.body + 4, x.end).filter((y) => y.type === 'keys' || y.type === 'ilst'));
    else if (x.type === 'trak') parts.push(...boxes(b, x.body, x.end).filter((y) => y.type === 'udta'));
  }
  let out = '';
  for (const p of parts) out += String.fromCharCode(...b.subarray(p.body, Math.min(p.end, p.body + 100_000))).toLowerCase() + ' ';
  return out;
}

/** The value of the com.android.capture.fps tag in a moov > meta (mdta keys + ilst), or null */
function captureFps(b: Uint8Array, moov: Box): number | null {
  const walk = (box: Box): number | null => {
    const meta = boxes(b, moov.body, moov.end).concat(boxes(b, moov.body, moov.end).flatMap((x) => (x.type === 'udta' ? boxes(b, x.body, x.end) : []))).find((x) => x.type === 'meta');
    void box;
    if (!meta) return null;
    const inner = boxes(b, meta.body + 4, meta.end);
    const keys = inner.find((x) => x.type === 'keys');
    const ilst = inner.find((x) => x.type === 'ilst');
    if (!keys || !ilst) return null;
    const count = u32(b, keys.body + 4);
    let at = keys.body + 8, index = -1;
    for (let i = 1; i <= count && at + 8 <= keys.end; i++) {
      const size = u32(b, at);
      const name = String.fromCharCode(...b.subarray(at + 8, at + size));
      if (name === 'com.android.capture.fps') { index = i; break; }
      at += size;
    }
    if (index < 0) return null;
    for (const item of boxes(b, ilst.body, ilst.end)) {
      if (u32(b, item.start + 4) !== index) continue;
      const data = boxes(b, item.body, item.end).find((x) => x.type === 'data');
      if (!data) return null;
      const kind = u32(b, data.body) & 0xffffff;
      const v = data.body + 8;
      if (kind === 23 && v + 4 <= data.end) return new DataView(b.buffer, b.byteOffset + v, 4).getFloat32(0);
      if (kind === 21 || kind === 0) return data.end - v === 4 ? u32(b, v) : data.end - v === 8 ? u64(b, v) : null;
      return null;
    }
    return null;
  };
  return walk(moov);
}

const MAX_MOOV_BYTES = 64 * 1024 * 1024;

async function readMoov(file: Blob): Promise<Uint8Array | null> {
  try {
    let offset = 0;
    for (let guard = 0; guard < 64 && offset + 8 <= file.size; guard++) {
      const head = new Uint8Array(await file.slice(offset, offset + 16).arrayBuffer());
      if (head.length < 8) return null;
      let size = u32(head, 0);
      const type = tag(head, 4);
      if (size === 1) { if (head.length < 16) return null; size = u64(head, 8); }
      else if (size === 0) size = file.size - offset;
      if (size < 8) return null;
      if (type === 'moov') return size > MAX_MOOV_BYTES ? null : new Uint8Array(await file.slice(offset, offset + size).arrayBuffer());
      offset += size;
    }
  } catch {
    return null;
  }
  return null;
}

/** Frames per second of an MP4 or MOV file, or null when it is another kind of file or cannot be read. */
export async function readFileFrameRate(file: Blob): Promise<number | null> {
  const moov = await readMoov(file);
  return moov ? frameRateFromMoov(moov) : null;
}

export type ClipInfo = { fps: number | null; preSlowed: boolean };

/** The frame rate, and whether the file looks saved already slowed down. Reads bytes of the file only. */
export async function readFileClipInfo(file: Blob): Promise<ClipInfo> {
  const moov = await readMoov(file);
  if (!moov) return { fps: null, preSlowed: false };
  const fps = frameRateFromMoov(moov);
  return { fps, preSlowed: preSlowedFromMoov(moov, fps) };
}

export const PRE_SLOWED_NOTE = 'This looks like a slow-motion clip. For accurate timing, film at 60 fps normal speed.';

/** The fps as the person reads it: 29.97 is 30, 59.94 is 60 */
export function displayFps(fps: number): number {
  return Math.round(fps);
}

/**
 * The one calm line under a bat angle that could not be read, when the clip was filmed below LOW_BAT_FPS.
 * Nothing at 50 fps or above, nothing when the fps is unknown, nothing when the bat was read.
 */
export function batBlurNote(fps: number | null, metric: { key: string; clearReason?: string }): string | null {
  if (fps == null || fps >= LOW_BAT_FPS) return null;
  if (metric.key !== 'batSwingPlane' || metric.clearReason !== 'bat') return null;
  return `Filmed at ${displayFps(fps)} fps, so the bat may blur. Film at 60 fps or in slow-mo next time for a bat angle.`;
}
