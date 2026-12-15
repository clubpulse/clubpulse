// Pure. The delivery as a physical flight: a fall under gravity from the hand to the pitch, then the same ballistic motion after the bounce
// (same direction, same speed, the same falling or rising arc), cut at the first collision with the batter. The part after that collision is the
// projection, and it carries on from exactly that point with the same arc. Ground frame: x off side, y towards the bowler, z up, metres.
import { BALL_RADIUS, BOUNCE_FRICTION_KEEP, GRAVITY, STUMPS_Y_BATTER } from '../constants';

export type P3 = { x: number; y: number; z: number };
export type Capsule = { a: P3; b: P3; r: number };
export type FlightIn = {
  release: P3;
  bounce: { x: number; y: number };
  paceMs: number | null;
  /** Where the tracker says the ball met the pad (LBW). The first collision with the colliders is used when there are any, this point otherwise. */
  impact: P3 | null;
  /** Where the path crosses the stump plane: across the line and how high */
  stump: { x: number; z: number } | null;
  colliders?: Capsule[];
};
export type Flight = {
  /** Hand to pitch */
  pre: P3[];
  /** Pitch to the first collision (or to the stumps when nothing is hit) */
  tracked: P3[];
  /** First collision to the stump plane; empty when nothing is hit */
  projected: P3[];
  /** The first collision, null when nothing is hit */
  hit: P3 | null;
  /** Seconds from release, for the clock of the replay */
  tBounce: number; tHit: number; tEnd: number;
};

export const DEFAULT_PACE_MS = 32;
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/** Distance from a point to a segment, for the ball against a capsule. */
export function segDistance(p: P3, a: P3, b: P3): number {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, l2 = abx * abx + aby * aby + abz * abz;
  const u = l2 < 1e-12 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / l2));
  return Math.hypot(p.x - (a.x + abx * u), p.y - (a.y + aby * u), p.z - (a.z + abz * u));
}

/** The first point along a path (finely sampled) where the ball, of radius `ballR`, touches a capsule. */
export function firstHit(path: (u: number) => P3, caps: Capsule[], ballR = BALL_RADIUS, steps = 1200): { u: number; point: P3 } | null {
  if (!caps.length) return null;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, p = path(u);
    for (const c of caps) if (segDistance(p, c.a, c.b) <= c.r + ballR) return { u, point: p };
  }
  return null;
}

/** z(t) = z0 + vz t - k t^2 through the bounce (t = 0, z = ball radius) and the given points; falls back to gravity when the points do not give a sensible arc. */
function fitArc(pts: Array<{ t: number; z: number }>): { vz: number; k: number } {
  const g2 = GRAVITY / 2, [p1, p2] = pts;
  if (p1 && p2 && Math.abs(p1.t - p2.t) > 1e-3) {
    const a = p1.t, b = p2.t, ya = p1.z - BALL_RADIUS, yb = p2.z - BALL_RADIUS, det = -a * b * b + a * a * b;
    const vz = (ya * -(b * b) - -(a * a) * yb) / det, k = (a * yb - b * ya) / det;
    if (Number.isFinite(vz) && Number.isFinite(k) && k > g2 * 0.5 && k < g2 * 1.5) return { vz, k };
  }
  const q = p1 ?? p2;
  return q && q.t > 1e-3 ? { vz: (q.z - BALL_RADIUS + g2 * q.t * q.t) / q.t, k: g2 } : { vz: 0, k: g2 };
}

export function flight(input: FlightIn, n = 48): Flight {
  const u0 = input.paceMs && input.paceMs > 3 ? input.paceMs : DEFAULT_PACE_MS, u1 = u0 * BOUNCE_FRICTION_KEEP;
  const r = input.release, b = { x: input.bounce.x, y: input.bounce.y, z: BALL_RADIUS };
  // Hand to pitch: a fall under gravity, as fast as the tracked pace, so the arc is the real one
  const d0 = Math.hypot(b.x - r.x, b.y - r.y), tb = Math.max(0.05, d0 / u0), v0 = (BALL_RADIUS - r.z + (GRAVITY / 2) * tb * tb) / tb;
  const pre: P3[] = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * tb; return { x: lerp(r.x, b.x, t / tb), y: lerp(r.y, b.y, t / tb), z: Math.max(BALL_RADIUS, r.z + v0 * t - (GRAVITY / 2) * t * t) }; });

  // After the bounce: along the line from the pitching point through the impact (or the stump point), at the post-bounce speed
  const I = input.impact, S = input.stump;
  const stumpY = STUMPS_Y_BATTER;
  const target = I ?? (S ? { x: S.x, y: stumpY, z: S.z } : { x: b.x, y: stumpY, z: BALL_RADIUS });
  const dir = { x: target.x - b.x, y: target.y - b.y }, len = Math.hypot(dir.x, dir.y) || 1, ux = dir.x / len, uy = dir.y / len;
  const t1 = I ? Math.hypot(I.x - b.x, I.y - b.y) / u1 : 0;
  const lenS = S ? Math.hypot(S.x - b.x, stumpY - b.y) : Math.abs(stumpY - b.y);
  const t2 = lenS / u1;
  const arc = fitArc([...(I ? [{ t: t1, z: I.z }] : []), ...(S ? [{ t: t2, z: S.z }] : [])]);
  // Straight on from the pitching point in the direction it was heading; with an impact point, the last stretch is nudged (smoothly: no kink at the
  // impact) to the tracked stump point
  const xLine = (y: number) => (Math.abs(uy) < 1e-6 ? b.x : b.x + (ux / uy) * (y - b.y));
  const iy = I ? I.y : stumpY, sNudge = I && S ? S.x - xLine(stumpY) : 0;
  const zArc = (t: number) => BALL_RADIUS + arc.vz * t - arc.k * t * t;
  const zNudge = I && S ? S.z - zArc(t2) : 0;
  const at = (t: number): P3 => {
    const y = b.y + uy * u1 * t, s = Math.min(1, Math.max(0, (iy - y) / (iy - stumpY || 1)));
    return { x: xLine(y) + sNudge * s * s, y, z: Math.max(BALL_RADIUS, zArc(t) + zNudge * s * s) };
  };
  const tTotal = t2 > 0 ? t2 : t1 + 0.1;
  // The first collision: the geometry of the batter, else the tracker's impact point
  const geo = firstHit((u) => at(u * tTotal), input.colliders ?? []);
  const tHit = geo ? geo.u * tTotal : I ? Math.min(t1, tTotal) : null;
  const hit: P3 | null = geo ? geo.point : I && tHit != null ? at(tHit) : null;
  const sample = (ta: number, tb2: number) => Array.from({ length: n + 1 }, (_, i) => at(lerp(ta, tb2, i / n)));
  const tracked = sample(0, tHit ?? tTotal), projected = hit && tHit != null ? sample(tHit, tTotal) : [];
  if (hit && tracked.length) tracked[tracked.length - 1] = hit;
  if (hit && projected.length) projected[0] = hit;
  return { pre, tracked, projected, hit, tBounce: tb, tHit: tb + (tHit ?? tTotal), tEnd: tb + tTotal };
}
