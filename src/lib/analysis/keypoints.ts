// Pure. A small, evenly spaced sample of the body points from a clip, saved with the result so the app can replay it
// turning in 3D. 33 points per frame, each [x, y, z] to three decimals; at most 24 frames (about 15 KB).

export type Point = { x: number; y: number; z?: number };
export type Keypoints = number[][][];
export const MAX_KEYPOINT_FRAMES = 24;

export function sampleKeypoints(frames: Point[][], max: number = MAX_KEYPOINT_FRAMES): Keypoints {
  const usable = frames.filter((f) => Array.isArray(f) && f.length >= 33);
  if (!usable.length) return [];
  return sampleIndexes(usable.length, max).map((i) => usable[i].slice(0, 33).map((p) => [round(p.x), round(p.y), round(p.z ?? 0)]));
}

/** The evenly spaced frame numbers a sample of `count` frames keeps, so a second array can be sampled in step. */
export function sampleIndexes(count: number, max: number = MAX_KEYPOINT_FRAMES): number[] {
  if (count <= 0) return [];
  const n = Math.min(max, count);
  return Array.from({ length: n }, (_, i) => (n === 1 ? 0 : Math.round((i * (count - 1)) / (n - 1))));
}

/**
 * The same sample of frames, but as real-world points in metres (MediaPipe world landmarks: hips at the origin,
 * y down). A frame the detector gave no world points for is left out and the whole sample is dropped, so the
 * replay never mixes real and made-up depth. Returns [] when any sampled frame lacks them.
 */
export function sampleWorld(frames: Array<Point[] | null | undefined>, max: number = MAX_KEYPOINT_FRAMES): Keypoints {
  const idx = sampleIndexes(frames.length, max);
  const out: Keypoints = [];
  for (const i of idx) {
    const f = frames[i];
    if (!Array.isArray(f) || f.length < 33) return [];
    out.push(f.slice(0, 33).map((p) => [round(p.x), round(p.y), round(p.z ?? 0)]));
  }
  return out;
}
const round = (v: number) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : 0);

/** Accepts only a well-formed sample back from the database; anything else is "no replay". */
export function validKeypoints(v: unknown): Keypoints | null {
  if (!Array.isArray(v) || !v.length || v.length > MAX_KEYPOINT_FRAMES) return null;
  for (const f of v) {
    if (!Array.isArray(f) || f.length !== 33) return null;
    for (const p of f) if (!Array.isArray(p) || p.length !== 3 || p.some((c) => typeof c !== 'number' || !Number.isFinite(c))) return null;
  }
  return v as Keypoints;
}

/** World points as they come back from the database: same shape as the image points. */
export const validWorld = validKeypoints;
