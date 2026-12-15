// Pure. A clip's body points turned into a smooth, upright, correctly turned batter for the 3D ground, plus the bat in
// his or her hands. Nothing here touches three.js.

import { figureFrame, type FigureOptions, type P3, type V3 } from './ground';

export type Hand = 'right' | 'left';
export type Pose = V3[];

/** A one-euro filter: steady when the body is still, quick to follow when it moves. */
export class OneEuro {
  private x = 0; private dx = 0; private ready = false;
  constructor(private minCutoff = 2, private beta = 0.5, private dCutoff = 1) {}
  private static alpha(cutoff: number, dt: number) { const tau = 1 / (2 * Math.PI * cutoff); return 1 / (1 + tau / dt); }
  next(value: number, dt: number): number {
    if (!this.ready) { this.ready = true; this.x = value; return value; }
    const d = (value - this.x) / dt;
    this.dx += OneEuro.alpha(this.dCutoff, dt) * (d - this.dx);
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);
    this.x += OneEuro.alpha(cutoff, dt) * (value - this.x);
    return this.x;
  }
}

/** Smooths every joint over time. `dt` is the gap between frames in seconds. */
export function smoothPoses(poses: Pose[], dt = 1 / 15): Pose[] {
  if (poses.length < 3) return poses;
  const filters = poses[0].map(() => [new OneEuro(), new OneEuro(), new OneEuro()]);
  return poses.map((pose) => pose.map((p, i) => ({ x: filters[i][0].next(p.x, dt), y: filters[i][1].next(p.y, dt), z: filters[i][2].next(p.z, dt) })));
}

const FEET = [27, 28, 29, 30, 31, 32];
const plant = (pose: Pose): Pose => {
  const floor = Math.min(...FEET.map((i) => pose[i].y));
  return pose.map((p) => ({ ...p, y: p.y - floor }));
};

/** Turns every joint about the vertical axis through the hips by `phi`. */
function yaw(pose: Pose, phi: number): Pose {
  const c = Math.cos(phi), s = Math.sin(phi);
  return pose.map((p) => ({ x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c }));
}

/**
 * The batter ready for the ground. Player frame: hips over the origin on the popping crease, y up, +z towards the
 * bowler. At the start the front shoulder (left for a right-hander, right for a left-hander, so a left-hander is the
 * mirror of a right-hander) points down the pitch, which is side-on; the rest of the clip turns from there.
 */
export function figureSequence(frames: P3[][], options: FigureOptions & { hand?: Hand } = {}): Pose[] {
  if (!frames.length) return [];
  const base = frames.map((f) => figureFrame(f, options));
  const front = options.hand === 'left' ? 12 : 11, back = options.hand === 'left' ? 11 : 12;
  const stance = base.slice(0, Math.max(1, Math.ceil(base.length * 0.25)));
  let sx = 0, sz = 0;
  for (const pose of stance) { sx += pose[front].x - pose[back].x; sz += pose[front].z - pose[back].z; }
  if (Math.hypot(sx, sz) < 1e-3) { sx = options.hand === 'left' ? -1 : 1; sz = 0; }
  const turned = base.map((pose) => yaw(pose, Math.atan2(-sx, sz)));
  return smoothPoses(turned).map(plant);
}

/** Where the bat is: the top of the handle, the shoulder where blade meets handle, and the toe; along the forearms. Metres, the pose's frame. */
export function batFor(pose: Pose): { handle: V3; shoulder: V3; toe: V3 } {
  const mid = (a: number, b: number): V3 => ({ x: (pose[a].x + pose[b].x) / 2, y: (pose[a].y + pose[b].y) / 2, z: (pose[a].z + pose[b].z) / 2 });
  const hands = mid(15, 16), elbows = mid(13, 14);
  let d = { x: (hands.x - elbows.x) * 0.7, y: (hands.y - elbows.y) * 0.7 - 0.5, z: (hands.z - elbows.z) * 0.7 };
  const n = Math.hypot(d.x, d.y, d.z) || 1;
  d = { x: d.x / n, y: d.y / n, z: d.z / n };
  const at = (t: number): V3 => ({ x: hands.x + d.x * t, y: hands.y + d.y * t, z: hands.z + d.z * t });
  return { handle: at(-0.15), shoulder: at(0.12), toe: at(0.72) };
}

/** Spread of a body: [shoulder width, hips-to-farthest-joint, height] for tests and sanity checks. */
export function bodyStats(pose: Pose) {
  const dist = (a: V3, b: V3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const hips: V3 = { x: (pose[23].x + pose[24].x) / 2, y: (pose[23].y + pose[24].y) / 2, z: (pose[23].z + pose[24].z) / 2 };
  const head = Math.max(pose[0].y, pose[7].y, pose[8].y);
  return { shoulders: dist(pose[11], pose[12]), farthest: Math.max(...pose.map((p) => dist(p, hips))), height: (head - Math.min(...FEET.map((i) => pose[i].y))) / 0.93 };
}
