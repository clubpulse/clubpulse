// The Net Lab ground frame (x off side, y towards the bowler, z up, metres) and the three.js world frame (X right, Y up, Z towards the camera).
// A viewer behind the bowler looking at the batter sees the off side on the left, so X = -x. The map is a pure rotation (no mirroring).
export type V3 = [number, number, number];
export const toWorld = (x: number, y: number, z = 0): V3 => [-x, z, y];
export const fromWorld = (w: V3): V3 => [-w[0], w[2], w[1]];
