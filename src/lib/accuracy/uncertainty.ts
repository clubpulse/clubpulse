import { cross, length, sub } from '../action-change/geometry';
import type { Vec3 } from '../action-change/types';

/** One-sigma position noise of a pose landmark, metres: across the picture (x, y) and in depth (z). Depth is much worse for one camera. */
export type Sigma = { xy: number; z: number };

/** Variance along a unit direction u, split into the part that comes from the picture plane and the part that comes from depth. */
export function dirVar(u: Vec3, s: Sigma): { xy: number; z: number } {
  const uz2 = Math.min(1, u[2] * u[2]);
  return { xy: s.xy * s.xy * (1 - uz2), z: s.z * s.z * uz2 };
}

function unit(a: Vec3): Vec3 | null {
  const l = length(a);
  return l < 1e-9 ? null : [a[0] / l, a[1] / l, a[2] / l];
}

export type Propagated = { sigma: number; depthShare: number };

/**
 * Error of the angle at joint B between the segments BA and BC, in degrees (one sigma). Each end of a segment
 * moves sideways to the segment, in the plane of the angle, and changes the angle by that move over the length.
 * Whether that sideways move is across the picture or in depth depends on the plane: a knee bending toward the
 * camera is measured through depth noise, a knee bending across the picture is not.
 */
export function jointAngleSigma(a: Vec3, b: Vec3, c: Vec3, s: Sigma): Propagated {
  const ba = sub(a, b);
  const bc = sub(c, b);
  const la = length(ba);
  const lc = length(bc);
  if (la < 1e-6 || lc < 1e-6) return { sigma: 180, depthShare: 0 };
  const n = unit(cross(ba, bc));
  // A straight limb has no plane: the bend could go any way, so use the mix.
  const dirA = n ? unit(cross(n, ba)) : null;
  const dirC = n ? unit(cross(bc, n)) : null;
  const mixed = { xy: (2 * s.xy * s.xy) / 3, z: (s.z * s.z) / 3 };
  const va = dirA ? dirVar(dirA, s) : mixed;
  const vc = dirC ? dirVar(dirC, s) : mixed;
  const xy = (va.xy + va.xy) / (la * la) + (vc.xy + vc.xy) / (lc * lc);
  const z = (va.z + va.z) / (la * la) + (vc.z + vc.z) / (lc * lc);
  const total = xy + z;
  return { sigma: (Math.sqrt(total) * 180) / Math.PI, depthShare: total > 0 ? z / total : 0 };
}

/** Error of the direction of a line on the ground plane (a shoulder or hip line) in degrees, one sigma. */
export function lineAzimuthSigma(left: Vec3, right: Vec3, s: Sigma): Propagated {
  const dx = right[0] - left[0];
  const dz = right[2] - left[2];
  const l = Math.hypot(dx, dz);
  if (l < 1e-6) return { sigma: 180, depthShare: 0 };
  const u: Vec3 = [-dz / l, 0, dx / l]; // perpendicular on the ground plane
  const v = dirVar(u, s);
  // Both ends move independently.
  const xy = (2 * v.xy) / (l * l);
  const z = (2 * v.z) / (l * l);
  const total = xy + z;
  return { sigma: (Math.sqrt(total) * 180) / Math.PI, depthShare: total > 0 ? z / total : 0 };
}

/** Error of the trunk's lean toward the hip-line direction (side-bend), degrees, one sigma. */
export function sideBendSigma(hipLeft: Vec3, hipRight: Vec3, trunkLength: number, s: Sigma): Propagated {
  const rx = hipRight[0] - hipLeft[0];
  const rz = hipRight[2] - hipLeft[2];
  const rl = Math.hypot(rx, rz);
  if (rl < 1e-6 || trunkLength < 0.1) return { sigma: 180, depthShare: 0 };
  const v = dirVar([rx / rl, 0, rz / rl], s);
  // The hip centre and shoulder centre are each the mean of two landmarks, so each moves by sigma over root two.
  const xy = v.xy / (trunkLength * trunkLength);
  const z = v.z / (trunkLength * trunkLength);
  const total = xy + z;
  return { sigma: (Math.sqrt(total) * 180) / Math.PI, depthShare: total > 0 ? z / total : 0 };
}

/** Error of a distance between two points measured along their line, metres, one sigma. */
export function separationSigma(p: Vec3, q: Vec3, s: Sigma): Propagated {
  const d = sub(q, p);
  const u = unit([d[0], 0, d[2]]);
  if (!u) return { sigma: Math.hypot(s.xy, s.z), depthShare: 0.5 };
  const v = dirVar(u, s);
  const xy = 2 * v.xy;
  const z = 2 * v.z;
  const total = xy + z;
  return { sigma: Math.sqrt(total), depthShare: total > 0 ? z / total : 0 };
}

export const Z90 = 1.645;
