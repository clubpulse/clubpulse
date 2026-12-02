// Pure. A small, evenly spaced sample of the body points from a clip, saved with the result so the app can replay it
// turning in 3D. 33 points per frame, each [x, y, z] to three decimals; at most 24 frames (about 15 KB).

export type Point = { x: number; y: number; z?: number };
export type Keypoints = number[][][];
export const MAX_KEYPOINT_FRAMES = 24;

export function sampleKeypoints(frames: Point[][], max: number = MAX_KEYPOINT_FRAMES): Keypoints {
  const usable = frames.filter((f) => Array.isArray(f) && f.length >= 33);
  if (!usable.length) return [];
  const n = Math.min(max, usable.length);
  const out: Keypoints = [];
  for (let i = 0; i < n; i++) {
    const f = usable[n === 1 ? 0 : Math.round((i * (usable.length - 1)) / (n - 1))];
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
