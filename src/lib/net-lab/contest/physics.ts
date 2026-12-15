// Pure. Flight of a cricket ball (gravity, drag), bounces and the roll on grass. Used by the outcome engine to fly a shot
// over the ground, and by the synthetic tests to make known deliveries.

import { AIR_DENSITY, BALL_MASS, BALL_RADIUS, BOUNCE_FRICTION_KEEP, BOUNCE_RESTITUTION, DRAG_COEFFICIENT, GRAVITY, ROLL_DECELERATION, SIM_DT, SIM_MAX_TIME, STOP_SPEED } from './constants';

export type V3 = { x: number; y: number; z: number };
export type FlightPoint = V3 & { t: number; phase: 'air' | 'roll'; /** Number of bounces so far */ bounces: number };

/** Drag per unit mass: a = -K |v| v */
export const DRAG_K = (0.5 * AIR_DENSITY * DRAG_COEFFICIENT * Math.PI * BALL_RADIUS * BALL_RADIUS) / BALL_MASS;

/** One step of free flight (semi-implicit, drag and gravity). */
export function stepAir(p: V3, v: V3, dt: number): { p: V3; v: V3 } {
  const speed = Math.hypot(v.x, v.y, v.z);
  const ax = -DRAG_K * speed * v.x, ay = -DRAG_K * speed * v.y, az = -GRAVITY - DRAG_K * speed * v.z;
  const nv = { x: v.x + ax * dt, y: v.y + ay * dt, z: v.z + az * dt };
  return { v: nv, p: { x: p.x + nv.x * dt, y: p.y + nv.y * dt, z: p.z + nv.z * dt } };
}

/** The ball in free flight from a start position and velocity, sampled every `dt`, until it reaches the ground or `until` seconds. */
export function flyArc(p0: V3, v0: V3, until = SIM_MAX_TIME, dt = SIM_DT): FlightPoint[] {
  const out: FlightPoint[] = [{ ...p0, t: 0, phase: 'air', bounces: 0 }];
  let p = p0, v = v0;
  for (let t = dt; t <= until + 1e-9; t += dt) {
    const s = stepAir(p, v, dt);
    p = s.p; v = s.v;
    if (p.z <= 0) { out.push({ ...p, z: 0, t, phase: 'air', bounces: 0 }); break; }
    out.push({ ...p, t, phase: 'air', bounces: 0 });
  }
  return out;
}

export type Flight = {
  points: FlightPoint[];
  /** Where it first came to ground, and when */
  firstBounce: (V3 & { t: number }) | null;
  /** Where it stopped, and when */
  stop: V3 & { t: number };
  /** Peak height */
  peak: number;
};

/** Fly a ball over grass: air, bounce (loses height and speed), repeat, then roll until it stops. */
export function flyOverGrass(p0: V3, v0: V3, maxTime = SIM_MAX_TIME, dt = SIM_DT): Flight {
  const points: FlightPoint[] = [{ ...p0, t: 0, phase: 'air', bounces: 0 }];
  let p = p0, v = v0, bounces = 0, firstBounce: Flight['firstBounce'] = null, peak = p0.z;
  let t = 0;
  while (t < maxTime) {
    t += dt;
    if (p.z <= 0 && Math.abs(v.z) < 0.8) {
      // Rolling: slows steadily along its heading
      const sp = Math.hypot(v.x, v.y);
      if (sp <= STOP_SPEED) break;
      const ns = Math.max(0, sp - ROLL_DECELERATION * dt);
      const k = ns / sp;
      v = { x: v.x * k, y: v.y * k, z: 0 };
      p = { x: p.x + v.x * dt, y: p.y + v.y * dt, z: 0 };
      points.push({ ...p, t, phase: 'roll', bounces });
      continue;
    }
    const s = stepAir(p, v, dt);
    p = s.p; v = s.v;
    if (p.z > peak) peak = p.z;
    if (p.z <= 0) {
      bounces += 1;
      p = { ...p, z: 0 };
      if (!firstBounce) firstBounce = { x: p.x, y: p.y, z: 0, t };
      v = { x: v.x * BOUNCE_FRICTION_KEEP, y: v.y * BOUNCE_FRICTION_KEEP, z: Math.abs(v.z) * BOUNCE_RESTITUTION };
    }
    points.push({ ...p, t, phase: p.z <= 0 ? 'roll' : 'air', bounces });
  }
  const last = points[points.length - 1];
  return { points, firstBounce, stop: { x: last.x, y: last.y, z: 0, t: last.t }, peak };
}

/** Velocity from speed (m/s), direction (0 = +y, positive towards +x) and launch angle (degrees above the ground). */
export function velocityFrom(speed: number, dirDeg: number, launchDeg: number): V3 {
  const d = (dirDeg * Math.PI) / 180, l = (launchDeg * Math.PI) / 180;
  return { x: speed * Math.cos(l) * Math.sin(d), y: speed * Math.cos(l) * Math.cos(d), z: speed * Math.sin(l) };
}

export const horizontal = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
