import { LM } from '../action-change/events';
import type { PoseFrame, Vec3 } from '../action-change/types';

/** Bone pairs whose length does not change during a delivery. */
export const BONES: readonly [number, number][] = [
  // The arms are left out on purpose. The elbow is the least reliable landmark and the synthetic skeleton
  // used for validation has no real elbow, so an arm constraint could not be checked here.
  [LM.lHip, LM.lKnee], [LM.lKnee, LM.lAnkle],
  [LM.rHip, LM.rKnee], [LM.rKnee, LM.rAnkle],
  [LM.lShoulder, LM.rShoulder], [LM.lHip, LM.rHip],
];

/**
 * How freely a landmark may be moved to fix a bone length. The hips and shoulders anchor the body and are the
 * best placed, so they barely move; the knees and ankles take up the correction.
 */
const FREEDOM: Record<number, number> = { [LM.lHip]: 0.15, [LM.rHip]: 0.15, [LM.lShoulder]: 0.3, [LM.rShoulder]: 0.3 };
const freedom = (k: number) => FREEDOM[k] ?? 1;

const dist = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** This player's own bone lengths: the median over the frames the model measured. */
export function boneLengths(frames: PoseFrame[], usable: boolean[]): number[] {
  return BONES.map(([a, b]) => {
    const ls: number[] = [];
    frames.forEach((f, i) => { if (usable[i] && f[a] && f[b]) ls.push(dist(f[a], f[b])); });
    return ls.length ? median(ls) : 0;
  });
}

/** How much the bone lengths wander from frame to frame, as a share of the length. A high number means the pose is unsteady. */
export function limbWander(frames: PoseFrame[], lengths: number[], usable: boolean[]): number {
  const rel: number[] = [];
  BONES.forEach(([a, b], k) => {
    if (lengths[k] <= 0) return;
    frames.forEach((f, i) => { if (usable[i]) rel.push(Math.abs(dist(f[a], f[b]) - lengths[k]) / lengths[k]); });
  });
  return rel.length ? median(rel) : 0;
}

/**
 * Pulls every bone back to this player's own length, a few passes of moving both ends half way.
 * A real arm or leg does not change length, so this removes the part of the noise that would stretch it.
 */
export function constrainLimbs(frames: PoseFrame[], lengths: number[], passes = 4): PoseFrame[] {
  return frames.map((src) => {
    const f = src.map((p) => [...p] as Vec3);
    for (let pass = 0; pass < passes; pass++) {
      BONES.forEach(([a, b], k) => {
        const L = lengths[k];
        if (L <= 0) return;
        const d = dist(f[a], f[b]);
        if (d < 1e-6) return;
        const wa = freedom(a), wb = freedom(b);
        const gap = (d - L) / d;
        for (let axis = 0; axis < 3; axis++) {
          const delta = (f[b][axis] - f[a][axis]) * gap;
          f[a][axis] += (delta * wa) / (wa + wb);
          f[b][axis] -= (delta * wb) / (wa + wb);
        }
      });
    }
    return f;
  });
}
