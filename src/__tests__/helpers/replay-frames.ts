// A standing body in picture points, for the replay tests. `heightShare` is how much of the picture height the player fills.
import type { P3 } from '@/lib/replay/ground';

export function standing(w: number, h: number, heightShare: number, zNoise = 0): P3[] {
  const Hp = heightShare * h; // body height in pixels
  const top = (h - Hp) / 2;
  const cx = w / 2;
  const f: P3[] = Array.from({ length: 33 }, () => [cx / w, (top + Hp / 2) / h, 0]);
  const put = (i: number, dx: number, fy: number) => { f[i] = [(cx + dx * Hp) / w, (top + fy * Hp) / h, 0]; };
  put(0, 0, 0.06); put(7, -0.03, 0.055); put(8, 0.03, 0.055);
  put(11, 0.1, 0.2); put(12, -0.1, 0.2); put(13, 0.12, 0.35); put(14, -0.12, 0.35); put(15, 0.11, 0.48); put(16, -0.11, 0.48);
  put(19, 0.11, 0.5); put(20, -0.11, 0.5);
  put(23, 0.06, 0.52); put(24, -0.06, 0.52); put(25, 0.07, 0.74); put(26, -0.07, 0.74);
  put(27, 0.07, 0.95); put(28, -0.07, 0.95); put(29, 0.07, 0.98); put(30, -0.07, 0.98); put(31, 0.09, 1); put(32, -0.09, 1);
  if (zNoise) f.forEach((p, i) => { p[2] = zNoise * (((i * 7) % 5) - 2); });
  return f;
}

/** The same body as real-world points: metres, hips at the origin, y down, z towards the camera negative. */
export function standingWorld(): P3[] {
  const H = 1.75;
  const f: P3[] = Array.from({ length: 33 }, () => [0, 0, 0]);
  const put = (i: number, dx: number, fy: number, z = 0) => { f[i] = [dx * H, (fy - 0.52) * H, z]; };
  put(0, 0, 0.06, -0.02); put(7, -0.03, 0.055); put(8, 0.03, 0.055);
  put(11, 0.1, 0.2); put(12, -0.1, 0.2); put(13, 0.12, 0.35, -0.1); put(14, -0.12, 0.35); put(15, 0.11, 0.48, -0.25); put(16, -0.11, 0.48, -0.25);
  put(19, 0.11, 0.5, -0.27); put(20, -0.11, 0.5, -0.27);
  put(23, 0.06, 0.52); put(24, -0.06, 0.52); put(25, 0.07, 0.74); put(26, -0.07, 0.74);
  put(27, 0.07, 0.95); put(28, -0.07, 0.95); put(29, 0.07, 0.98); put(30, -0.07, 0.98); put(31, 0.09, 1, -0.08); put(32, -0.09, 1, -0.08);
  return f;
}
