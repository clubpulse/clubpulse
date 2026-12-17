/**
 * The auto-zoom on a far batter, for the clean video only. Worked out once per clip from the stored pose frames:
 * a window around the median player centre, sized by the 90th-percentile body box plus room for the swing. Pure and
 * display only; nothing is drawn on the video, it is shown through a CSS transform.
 */
import { MIN_VISIBILITY } from '@/lib/analysis/pose-metrics';
import { OVERLAY_JOINTS } from '@/lib/analysis/pose-overlay';

type Pt = { x: number; y: number; visibility?: number };

/** A player shorter than this share of the frame's height makes it a far clip */
export const FAR_SHARE = 0.3;
export const MAX_ZOOM = 2.8;
/** Room around the batter: the swing reaches about this much wider and taller than the body box */
const PAD_W = 2.2, PAD_H = 1.4;
const MIN_FRAMES = 3;

export type ZoomBox = { zoom: number; /** window left and top, 0..1 of the frame */ x0: number; y0: number; /** window centre */ cx: number; cy: number };

const sorted = (v: number[]) => [...v].sort((a, b) => a - b);
const median = (v: number[]) => sorted(v)[Math.floor(v.length / 2)];
const quantile = (v: number[], q: number) => { const s = sorted(v); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };

/** Null for a close clip, for too few readable frames, or when zooming would not help. `far` forces the far path when the caller already knows. */
export function clipZoomBox(frames: Pt[][] | null | undefined, far = false): ZoomBox | null {
  if (!frames || frames.length === 0) return null;
  const hs: number[] = [], ws: number[] = [], cxs: number[] = [], cys: number[] = [];
  for (const lm of frames) {
    const body = OVERLAY_JOINTS.map((i) => lm?.[i]).filter((p): p is Pt => !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && (p.visibility ?? 0) >= MIN_VISIBILITY);
    if (body.length < 4) continue;
    const xs = body.map((p) => p.x), ys = body.map((p) => p.y);
    hs.push(Math.max(...ys) - Math.min(...ys)); ws.push(Math.max(...xs) - Math.min(...xs));
    cxs.push((Math.max(...xs) + Math.min(...xs)) / 2); cys.push((Math.max(...ys) + Math.min(...ys)) / 2);
  }
  if (hs.length < MIN_FRAMES) return null;
  if (!far && median(hs) >= FAR_SHARE) return null;
  const bw = Math.max(quantile(ws, 0.9) * PAD_W, 0.08), bh = Math.max(quantile(hs, 0.9) * PAD_H, 0.08);
  // A uniform zoom shows 1/zoom of the width and of the height, so the window must hold the padded box in both
  const zoom = Math.min(MAX_ZOOM, 1 / Math.max(bw, bh));
  if (!(zoom > 1.15)) return null;
  const half = 0.5 / zoom;
  const clamp = (v: number) => Math.min(1 - half, Math.max(half, v));
  const cx = clamp(median(cxs)), cy = clamp(median(cys));
  return { zoom, x0: cx - half, y0: cy - half, cx, cy };
}

/** The CSS for the video element inside its overflow-hidden box. Mirroring is kept: the window is taken from the mirrored picture. */
export function zoomStyle(box: ZoomBox, mirrored: boolean): { transformOrigin: string; transform: string } {
  const x0 = mirrored ? 1 - box.x0 - 1 / box.zoom : box.x0;
  return {
    transformOrigin: '0 0',
    transform: `scale(${box.zoom.toFixed(4)}) translate(${(-x0 * 100).toFixed(3)}%, ${(-box.y0 * 100).toFixed(3)}%)${mirrored ? ' translate(100%, 0) scaleX(-1)' : ''}`,
  };
}
