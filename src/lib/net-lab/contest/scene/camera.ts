// A pinhole camera in world coordinates, pure maths: the same conventions as three's PerspectiveCamera. It places the markers and the
// drag handles on the still render (low-end devices), and turns a touch into a point on the ground in every tier.
import { toWorld, type V3 } from './frame';

export type Cam = { pos: V3; target: V3; fov: number; aspect: number };
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function basis(cam: Cam) {
  const f = norm(sub(cam.target, cam.pos));
  // Looking straight down has no horizontal "right" from up = Y, so lean on Z there: the bowler is up the screen, the off side on the right.
  const up: V3 = Math.abs(f[1]) > 0.9995 ? [0, 0, 1] : [0, 1, 0];
  const r = norm(cross(f, up));
  return { f, r, u: cross(r, f) };
}

/** World point to 0..1 screen coordinates (origin top left), or null behind the camera. */
export function project(cam: Cam, p: V3): { x: number; y: number; depth: number } | null {
  const { f, r, u } = basis(cam), d = sub(p, cam.pos), zc = dot(d, f);
  if (zc <= 0.05) return null;
  const th = Math.tan((cam.fov * Math.PI) / 360);
  return { x: (dot(d, r) / (zc * th * cam.aspect) + 1) / 2, y: (1 - dot(d, u) / (zc * th)) / 2, depth: zc };
}

/** A touch at 0..1 screen coordinates to the point where it meets the horizontal plane Y = planeY, or null if it points at the sky. */
export function groundHit(cam: Cam, nx: number, ny: number, planeY = 0): V3 | null {
  const { f, r, u } = basis(cam), th = Math.tan((cam.fov * Math.PI) / 360);
  const ax = (nx * 2 - 1) * th * cam.aspect, ay = (1 - ny * 2) * th;
  const dir: V3 = [f[0] + r[0] * ax + u[0] * ay, f[1] + r[1] * ax + u[1] * ay, f[2] + r[2] * ax + u[2] * ay];
  if (dir[1] >= -1e-6) return null;
  const t = (planeY - cam.pos[1]) / dir[1];
  return t > 0 ? [cam.pos[0] + dir[0] * t, planeY, cam.pos[2] + dir[2] * t] : null;
}

export const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const lerpCam = (a: Cam, b: Cam, t: number): Cam => ({ pos: lerp3(a.pos, b.pos, t), target: lerp3(a.target, b.target, t), fov: a.fov + (b.fov - a.fov) * t, aspect: b.aspect });
export const smooth = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };

/** The tilted ground camera (steep = degrees above the horizon) that frames a boundary of radius R, the batter at the bottom of the picture. */
export function groundCamFor(R: number, steep: number, aspect: number): Cam {
  const fov = 46, tan = Math.tan((fov * Math.PI) / 360), fit = (R * 2.75) / (2 * tan * aspect), d = Math.max(R * 1.1, Math.min(fit, R * 3.6));
  const el = (steep * Math.PI) / 180, ty = R * 0.06;
  return { pos: toWorld(0, ty - Math.cos(el) * d, Math.sin(el) * d), target: toWorld(0, ty, 0), fov, aspect };
}
/** Straight down, the bowler up the screen and the off side on the right. */
export function topCamFor(R: number, aspect: number): Cam {
  const fov = 30, tan = Math.tan((fov * Math.PI) / 360), d = Math.max((R * 2.25) / (2 * tan * Math.min(aspect, 1.6)), (R * 2.25) / (2 * tan));
  return { pos: toWorld(0, 0, Math.min(d, 900)), target: toWorld(0, 0, 0), fov, aspect };
}
