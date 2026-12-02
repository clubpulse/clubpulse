// Pure. Turns one frame of body points into flat screen points after turning the figure about its vertical axis, so a
// player can rotate a clip's replay. MediaPipe's 33 points; x, y are 0..1 across the picture, z is depth.

/** Pairs of points joined by a line: torso, arms and legs. Face points are left out. */
export const BONES: Array<[number, number]> = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [15, 19], [16, 20],
];
export const HEAD = 0;

export type P3 = [number, number, number];
export type P2 = { x: number; y: number };

/** `yaw` in radians. The figure turns about the middle of the hips; the result is centred on 0 and spans about -0.5..0.5. */
export function project(frame: P3[], yaw: number): P2[] {
  const hip: P3 = [(frame[23][0] + frame[24][0]) / 2, (frame[23][1] + frame[24][1]) / 2, (frame[23][2] + frame[24][2]) / 2];
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return frame.map(([x, y, z]) => {
    const dx = x - hip[0], dz = z - hip[2];
    // MediaPipe's z uses about the same scale as x
    return { x: dx * c + dz * s, y: y - hip[1] };
  });
}

/** A line between two screen points as a position, length and angle, for drawing with a rotated View. */
export function segment(a: P2, b: P2, scale: number): { cx: number; cy: number; length: number; angle: number } {
  const dx = (b.x - a.x) * scale, dy = (b.y - a.y) * scale;
  return { cx: ((a.x + b.x) / 2) * scale, cy: ((a.y + b.y) / 2) * scale, length: Math.hypot(dx, dy), angle: Math.atan2(dy, dx) };
}
