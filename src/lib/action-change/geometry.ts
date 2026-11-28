import type { Vec3 } from './types';

export const DEG = 180 / Math.PI;

export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const length = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export const mid = (a: Vec3, b: Vec3): Vec3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];

export function unit(a: Vec3): Vec3 | null {
  const l = length(a);
  return l > 1e-9 ? scale(a, 1 / l) : null;
}

/** Angle at b between a and c, in degrees. */
export function angleAt(a: Vec3, b: Vec3, c: Vec3): number | null {
  const u = unit(sub(a, b));
  const v = unit(sub(c, b));
  if (!u || !v) return null;
  return Math.acos(Math.max(-1, Math.min(1, dot(u, v)))) * DEG;
}

/** Distance from point p to the line through a and b. */
export function distanceToLine(p: Vec3, a: Vec3, b: Vec3): number | null {
  const dir = unit(sub(b, a));
  if (!dir) return null;
  return length(cross(sub(p, a), dir));
}

/** Direction of a left-to-right line on the ground plane (x, z), in degrees. */
export function azimuth(left: Vec3, right: Vec3): number | null {
  const dx = right[0] - left[0];
  const dz = right[2] - left[2];
  if (Math.hypot(dx, dz) < 1e-6) return null;
  return Math.atan2(dz, dx) * DEG;
}

/** Wrap an angle to -180..180. */
export function wrap(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/** Remove the 360 degree jumps so a turning line reads as one smooth angle. Missing values are carried over. */
export function unwrapSeries(values: (number | null)[]): (number | null)[] {
  const out: (number | null)[] = [];
  let prev: number | null = null;
  let offset = 0;
  for (const v of values) {
    if (v === null) { out.push(null); continue; }
    if (prev !== null) {
      const raw = v + offset;
      const jump = raw - prev;
      if (jump > 180) offset -= 360 * Math.round(jump / 360);
      else if (jump < -180) offset += 360 * Math.round(-jump / 360);
    }
    const next = v + offset;
    out.push(next);
    prev = next;
  }
  return out;
}

export function mean(values: number[]): number {
  return values.reduce((s, v) => s + v, 0) / values.length;
}

export function sd(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / (values.length - 1));
}

export function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
