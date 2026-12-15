// Pure. Real cricket ground measurements (metres) and the maths that stands a clip's body points on the pitch.
// Nothing here touches three.js, so it can be tested.

export const GROUND = {
  pitchLength: 20.12,
  pitchWidth: 3.05,
  poppingCreaseFromStumps: 1.22,
  stumpHeight: 0.711,
  stumpSpan: 0.2286,
  /** Distance from the middle of the square to the rope. */
  boundaryRadius: 62,
  squareSize: 22,
  pavilion: { z: -78, width: 36, depth: 9, height: 8 },
  /** Real bowling creases sit at the stumps, return creases 1.32 m either side of the middle stump. */
  returnCreaseOffset: 1.32,
} as const;

export type P3 = [number, number, number];
export type V3 = { x: number; y: number; z: number };

export type FigureOptions = {
  /** The points are real-world metres (MediaPipe world landmarks: hips at the origin, y down), not picture points. */
  world?: boolean;
  /** Picture size in pixels. Picture x and y are fractions of different lengths, so they must be turned into pixels first. */
  size?: [number, number];
  /** How tall the person is taken to be when the points do not give a believable height. */
  heightM?: number;
};

/** No joint may sit further than this from the hips, and the body is never deeper than +-DEPTH_M around them. */
export const MAX_FROM_HIPS_M = 1.0;
export const DEPTH_M = 0.5;
const FEET = [27, 28, 29, 30, 31, 32];
const finite = (v: number) => (Number.isFinite(v) ? v : 0);

/** Moves two points along the line between them so they sit within [min, max] metres of each other, about their middle. */
function fitPair(p: V3[], a: number, b: number, min: number, max: number) {
  const dx = p[b].x - p[a].x, dy = p[b].y - p[a].y, dz = p[b].z - p[a].z;
  const len = Math.hypot(dx, dy, dz);
  const target = Math.min(max, Math.max(min, len));
  if (Math.abs(target - len) < 1e-9) return;
  const mid = { x: (p[a].x + p[b].x) / 2, y: (p[a].y + p[b].y) / 2, z: (p[a].z + p[b].z) / 2 };
  // With no direction to go on, a body is widest across the picture.
  const u = len > 1e-4 ? { x: dx / len, y: dy / len, z: dz / len } : { x: 1, y: 0, z: 0 };
  p[a] = { x: mid.x - (u.x * target) / 2, y: mid.y - (u.y * target) / 2, z: mid.z - (u.z * target) / 2 };
  p[b] = { x: mid.x + (u.x * target) / 2, y: mid.y + (u.y * target) / 2, z: mid.z + (u.z * target) / 2 };
}

/** Standing height (m) a set of real-world points implies, head to the lowest foot. */
export function worldHeight(frame: P3[]): number {
  const top = Math.min(frame[0][1], frame[7][1], frame[8][1]);
  const feet = Math.max(...FEET.map((i) => frame[i][1]));
  // The crown of the head is a little above the nose and ears.
  return (feet - top) / 0.93;
}

/**
 * Body points from one frame as metres, y up, +z towards the camera, with the hips over (0, ., 0) and the lowest
 * foot on y = 0. Always a standing body: depth is clamped to +-0.5 m around the hips, no joint sits more than 1 m
 * from the hips, and the shoulders are kept 0.3-0.5 m apart.
 *
 * Picture points (x, y across the picture 0..1, y down, z about the width scale) are turned into pixels first,
 * so a landscape clip is not stretched sideways. Real-world points are used as they are when they give a believable
 * height. A frame with no depth (z = 0) simply gives a flat body.
 */
export function figureFrame(frame: P3[], options: number | FigureOptions = {}): V3[] {
  const opt: FigureOptions = typeof options === 'number' ? { heightM: options } : options;
  const heightM = opt.heightM ?? 1.75;
  const pts: P3[] = frame.map(([x, y, z]) => [finite(x), finite(y), finite(z)]);
  let out: V3[];
  if (opt.world) {
    const h = worldHeight(pts);
    const k = h >= 1.0 && h <= 2.1 ? 1 : heightM / Math.max(h, 0.05);
    out = pts.map(([x, y, z]) => ({ x: x * k, y: -y * k, z: -z * k }));
  } else {
    const [w, hgt] = opt.size && opt.size[0] > 0 && opt.size[1] > 0 ? opt.size : [1, 1];
    const feet = Math.max(...FEET.map((i) => pts[i][1])) * hgt;
    const top = Math.min(pts[0][1], pts[7][1], pts[8][1]) * hgt;
    const k = (heightM * 0.93) / Math.max(feet - top, 0.05 * hgt);
    out = pts.map(([x, y, z]) => ({ x: x * w * k, y: -y * hgt * k, z: -z * w * k }));
  }

  const hip = { x: (out[23].x + out[24].x) / 2, y: (out[23].y + out[24].y) / 2, z: (out[23].z + out[24].z) / 2 };
  out = out.map((p) => ({ x: p.x - hip.x, y: p.y - hip.y, z: p.z - hip.z }));
  if (!opt.world) out = out.map((p) => ({ ...p, z: Math.max(-DEPTH_M, Math.min(DEPTH_M, p.z)) }));
  out = out.map((p) => {
    const d = Math.hypot(p.x, p.y, p.z);
    return d > MAX_FROM_HIPS_M ? { x: (p.x / d) * MAX_FROM_HIPS_M, y: (p.y / d) * MAX_FROM_HIPS_M, z: (p.z / d) * MAX_FROM_HIPS_M } : p;
  });
  fitPair(out, 11, 12, 0.3, 0.5);
  fitPair(out, 23, 24, 0.18, 0.34);

  const floor = Math.min(...FEET.map((i) => out[i].y));
  return out.map((p) => ({ x: p.x, y: p.y - floor, z: p.z }));
}

/** Where the six stumps stand: [x, z] pairs, both ends. */
export function stumpPositions(): Array<[number, number]> {
  const half = GROUND.pitchLength / 2;
  const out: Array<[number, number]> = [];
  for (const end of [-half, half]) for (const dx of [-GROUND.stumpSpan / 2 + 0.0, 0, GROUND.stumpSpan / 2]) out.push([dx * 1, end]);
  return out;
}

/** The lines painted on the pitch: popping crease and return creases at each end, as [x1, z1, x2, z2]. */
export function creaseLines(): Array<[number, number, number, number]> {
  const half = GROUND.pitchLength / 2;
  const lines: Array<[number, number, number, number]> = [];
  for (const sign of [-1, 1]) {
    const bowling = sign * half;
    const popping = sign * (half - GROUND.poppingCreaseFromStumps);
    lines.push([-GROUND.pitchWidth / 2, bowling, GROUND.pitchWidth / 2, bowling]);
    lines.push([-GROUND.pitchWidth / 2 - 0.3, popping, GROUND.pitchWidth / 2 + 0.3, popping]);
    for (const dx of [-GROUND.returnCreaseOffset, GROUND.returnCreaseOffset]) lines.push([dx, bowling, dx, bowling - sign * 1.2]);
  }
  return lines;
}

/** Pairs of body points joined by a line: torso, arms and legs (MediaPipe's 33 points). */
export const BONES: Array<[number, number]> = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [15, 19], [16, 20],
];
export const HEAD_POINT = 0;
