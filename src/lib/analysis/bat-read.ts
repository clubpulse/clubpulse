/**
 * Reads the bat's angle from the video around contact (far clips). For a few frames either side of contact the
 * hands are found from the pose, a picture of the area around them is cut out, and the bat line is looked for in
 * it (see bat-line.ts). The COCO "baseball bat" box from the object detector narrows the search when it fires
 * near the hands; otherwise the whole area around the hands is searched.
 */
import { combineBatFrames, findBatLine, toGray, type BatRead, type Pt } from '@/lib/analysis/bat-line';
import { loadDetector } from '@/lib/analysis/far-pipeline';
import { L, type Landmark } from '@/lib/analysis/pose-metrics';

/** Frames read either side of contact, in seconds */
export const BAT_OFFSETS = [-0.05, -0.025, 0, 0.025, 0.05];

export type BatReadOptions = {
  video: HTMLVideoElement;
  contactTime: number;
  seekTo: (video: HTMLVideoElement, time: number, wait?: boolean) => Promise<void>;
  /** Landmarks and the clock of the kept frames */
  frames: Landmark[][];
  times: number[];
  /** The batter's height in source pixels */
  batterPx: number;
  hand: 'left' | 'right';
  log: boolean;
};

/** Hands and elbows at time t, in source pixels, from the two kept frames either side */
export function handsAt(frames: Landmark[][], times: number[], t: number, w: number, h: number): { hands: Pt; elbows: Pt[] } | null {
  if (frames.length === 0) return null;
  let hi = times.findIndex((x) => x >= t);
  if (hi < 0) hi = times.length - 1;
  const lo = Math.max(0, hi - 1);
  const span = times[hi] - times[lo];
  const u = span > 1e-6 ? Math.min(1, Math.max(0, (t - times[lo]) / span)) : 0;
  const read = (idx: number[]): { x: number; y: number; ok: boolean } => {
    const pts = [lo, hi].map((fi) => {
      const lm = frames[fi];
      const seen = idx.filter((i) => (lm[i]?.visibility ?? 0) >= 0.3);
      if (seen.length === 0) return null;
      return { x: seen.reduce((s, i) => s + lm[i].x, 0) / seen.length, y: seen.reduce((s, i) => s + lm[i].y, 0) / seen.length };
    });
    const a = pts[0], b = pts[1];
    if (!a && !b) return { x: 0, y: 0, ok: false };
    const p = !a ? b! : !b ? a : { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
    return { x: p.x * w, y: p.y * h, ok: true };
  };
  const hands = read([L.lWrist, L.rWrist]);
  if (!hands.ok) return null;
  const elbow = read([L.lElbow, L.rElbow]);
  return { hands: { x: hands.x, y: hands.y }, elbows: elbow.ok ? [{ x: elbow.x, y: elbow.y }] : [] };
}

/** Shoulders and hips at time t in source pixels (the model places hidden ones too), nearest kept frame */
export function bodyAt(frames: Landmark[][], times: number[], t: number, w: number, h: number): Pt[] | null {
  if (frames.length === 0) return null;
  let idx = 0;
  for (let i = 1; i < times.length; i++) if (Math.abs(times[i] - t) < Math.abs(times[idx] - t)) idx = i;
  const lm = frames[idx];
  const pts = [L.lShoulder, L.rShoulder, L.rHip, L.lHip].map((i) => lm[i]);
  if (pts.some((p) => !p || (p.visibility ?? 0) < 0.05)) return null;
  return pts.map((p) => ({ x: p.x * w, y: p.y * h }));
}

export async function readBat(o: BatReadOptions): Promise<BatRead> {
  const { video } = o;
  const w = video.videoWidth, h = video.videoHeight;
  const whys: string[] = [];
  const found: { angle: number; strength: number; lengthPx: number; handle: Pt; toe: Pt; source: 'batBox' | 'handAnchor'; time: number }[] = [];
  let detector: Awaited<ReturnType<typeof loadDetector>> | null = null;
  try {
    detector = await loadDetector(['baseball bat'], 0.1).catch(() => null);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return { value: null, source: 'none', lengthPx: 0, frames: 0, why: ['no canvas'] };
    const radius = 0.5 * o.batterPx;
    // Small pictures are enlarged so a thin handle spans a few pixels
    const scale = Math.min(3, Math.max(1, 320 / (2 * radius)));
    for (const offset of BAT_OFFSETS) {
      const t = Math.max(0, Math.min(video.duration - 0.05, o.contactTime + offset));
      const at = handsAt(o.frames, o.times, t, w, h);
      if (!at) { whys.push(`t=${t.toFixed(3)}: hands not found`); continue; }
      try { await o.seekTo(video, t, true); } catch (err) { whys.push(`t=${t.toFixed(3)}: seek failed (${err instanceof Error ? err.message : String(err)})`); continue; }
      const x0 = Math.max(0, Math.round(at.hands.x - radius)), y0 = Math.max(0, Math.round(at.hands.y - radius));
      const x1 = Math.min(w, Math.round(at.hands.x + radius)), y1 = Math.min(h, Math.round(at.hands.y + radius));
      const cw = x1 - x0, ch = y1 - y0;
      if (cw < 20 || ch < 20) { whys.push(`t=${t.toFixed(3)}: hands at the edge of the picture`); continue; }
      canvas.width = Math.round(cw * scale);
      canvas.height = Math.round(ch * scale);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(video, x0, y0, cw, ch, 0, 0, canvas.width, canvas.height);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const gray = { data: toGray(pixels.data, canvas.width, canvas.height), width: canvas.width, height: canvas.height };
      const anchor = { x: (at.hands.x - x0) * scale, y: (at.hands.y - y0) * scale };
      const avoid = at.elbows.map((e) => ({ x: (e.x - x0) * scale, y: (e.y - y0) * scale }));
      const batterPx = o.batterPx * scale;
      const bodyPx = bodyAt(o.frames, o.times, t, w, h);
      const body = bodyPx?.map((p) => ({ x: (p.x - x0) * scale, y: (p.y - y0) * scale }));

      // (a) the detector's bat box, when it fires near the hands
      let area: { x: number; y: number; w: number; h: number } | undefined;
      if (detector) {
        const boxes = (detector.detect(canvas).detections ?? []).flatMap((d) => {
          const b = d.boundingBox;
          return b ? [{ x: b.originX, y: b.originY, w: b.width, h: b.height, score: d.categories[0]?.score ?? 0 }] : [];
        });
        const near = boxes
          .filter((b) => anchor.x >= b.x - 0.1 * batterPx && anchor.x <= b.x + b.w + 0.1 * batterPx && anchor.y >= b.y - 0.1 * batterPx && anchor.y <= b.y + b.h + 0.1 * batterPx)
          .sort((a, b) => b.score - a.score)[0];
        if (near) { const pad = 0.15; area = { x: near.x - pad * near.w, y: near.y - pad * near.h, w: near.w * (1 + 2 * pad), h: near.h * (1 + 2 * pad) }; }
      }
      let result = area ? findBatLine(gray, anchor, { batterPx, area, avoid, body, source: 'batBox' }) : null;
      // (b) otherwise, or when the box gave nothing, the area around the hands
      if (!result || !result.ok) result = findBatLine(gray, anchor, { batterPx, avoid, body, source: 'handAnchor' });
      if (!result.ok) { whys.push(`t=${t.toFixed(3)}: ${result.why}`); continue; }
      const back = (p: Pt): Pt => ({ x: (x0 + p.x / scale) / w, y: (y0 + p.y / scale) / h });
      found.push({
        angle: result.angle, strength: result.strength, lengthPx: result.lengthPx / scale,
        handle: back(result.handle), toe: back(result.toe), source: result.source, time: t,
      });
      if (o.log) console.info(`[far] bat t=${t.toFixed(3)} ${result.source} angle ${result.angle.toFixed(1)} length ${Math.round(result.lengthPx / scale)} px strength ${result.strength.toFixed(2)} ${result.info ?? ''}`);
    }
  } catch (err) {
    whys.push(`error: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    detector?.close();
  }
  const read = combineBatFrames(found, o.contactTime, whys, BAT_OFFSETS.length, { w, h });
  if (o.log) console.info('[far] bat', JSON.stringify({ source: read.source, lengthPx: read.lengthPx, frames: read.frames, value: read.value, why: read.why }));
  return read;
}
