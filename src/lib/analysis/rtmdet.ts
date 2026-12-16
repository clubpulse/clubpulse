// RTMDet person detector (Apache-2.0, ONNX with the NMS baked in), the browser's replacement for MediaPipe's person detector on the batting path.
// Pure helpers: how a frame is prepared and how the model's rows become boxes. Mirrors rtmlib (the same code the pose service runs on the server):
// the frame is shrunk to fit 640 by 640 keeping its shape, placed top-left on grey 114, and read as BGR with mean [103.53, 116.28, 123.675] and std [57.375, 57.12, 58.395].
import type { Detection } from '@/lib/analysis/player-track';

export const DET_SIZE = 640;
export const DET_PAD = 114;
export const DET_MIN_SCORE = 0.3;
const MEAN_BGR = [103.53, 116.28, 123.675] as const;
const STD_BGR = [57.375, 57.12, 58.395] as const;

export type Letterbox = { ratio: number; width: number; height: number };

export function letterbox(frameW: number, frameH: number, size = DET_SIZE): Letterbox {
  const ratio = Math.min(size / frameH, size / frameW);
  return { ratio, width: Math.max(1, Math.floor(frameW * ratio)), height: Math.max(1, Math.floor(frameH * ratio)) };
}

/** RGBA pixels of the padded square to the model's planar float input, channel order B, G, R. */
export function toDetTensor(rgba: ArrayLike<number>, size = DET_SIZE): Float32Array {
  const n = size * size;
  const out = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    const r = rgba[i * 4], g = rgba[i * 4 + 1], b = rgba[i * 4 + 2];
    out[i] = (b - MEAN_BGR[0]) / STD_BGR[0];
    out[n + i] = (g - MEAN_BGR[1]) / STD_BGR[1];
    out[2 * n + i] = (r - MEAN_BGR[2]) / STD_BGR[2];
  }
  return out;
}

/**
 * dets is [1, N, 5] (x1, y1, x2, y2, score) in the padded square, labels is [1, N]. People are class 0. Boxes come back in frame pixels,
 * clipped to the frame, highest score first, so the same input always gives the same list.
 */
export function parseDetections(dets: ArrayLike<number>, labels: ArrayLike<number | bigint>, lb: Letterbox, frameW: number, frameH: number, minScore = DET_MIN_SCORE): Detection[] {
  const rows = Math.floor(dets.length / 5);
  const out: Detection[] = [];
  for (let i = 0; i < rows; i++) {
    const score = Number(dets[i * 5 + 4]);
    if (!(score >= minScore) || Number(labels[i]) !== 0) continue;
    const x1 = Math.max(0, Number(dets[i * 5]) / lb.ratio), y1 = Math.max(0, Number(dets[i * 5 + 1]) / lb.ratio);
    const x2 = Math.min(frameW, Number(dets[i * 5 + 2]) / lb.ratio), y2 = Math.min(frameH, Number(dets[i * 5 + 3]) / lb.ratio);
    if (x2 - x1 < 1 || y2 - y1 < 1) continue;
    out.push({ box: { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }, score });
  }
  return out.sort((a, b) => b.score - a.score || a.box.x - b.box.x || a.box.y - b.box.y);
}
