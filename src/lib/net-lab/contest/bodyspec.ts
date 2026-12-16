// Pure and three-free, so the server can validate and gate GVHMR output without pulling the 3D library in. How the motion is used is in body.ts.
export const SMPL_JOINTS = 24;
/** The SMPL kinematic tree: the parent of each joint (the pelvis has none) */
export const SMPL_PARENT = [-1, 0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9, 9, 12, 13, 14, 16, 17, 18, 19, 20, 21] as const;
export const MAX_FRAMES = 600;
export const MAX_SECONDS = 20;

export type BodyMotion = {
  fps: number;
  /** T x 3 */ globalOrient: number[][];
  /** T x 63 */ bodyPose: number[][];
  /** T x 3 */ transl: number[][];
  /** The frame where the bat or pad met the ball, when the tracker found it */
  impactFrame: number | null;
};

const finite = (v: unknown, lim: number): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= lim;
const rows = (v: unknown, width: number, lim: number, T: number): number[][] | null => {
  if (!Array.isArray(v) || v.length !== T) return null;
  const out: number[][] = [];
  for (const r of v) { if (!Array.isArray(r) || r.length !== width || !r.every((x) => finite(x, lim))) return null; out.push(r as number[]); }
  return out;
};

/** Accept a motion in the shape GVHMR's SMPL output has, or null. Size, length and values are bounded so a bad service cannot send a large or odd body. */
export function parseBodyMotion(raw: unknown): BodyMotion | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!finite(r.fps, 240) || (r.fps as number) < 5) return null;
  const T = Array.isArray(r.transl) ? r.transl.length : 0;
  if (T < 8 || T > MAX_FRAMES || T / (r.fps as number) > MAX_SECONDS) return null;
  const globalOrient = rows(r.globalOrient, 3, 7, T), bodyPose = rows(r.bodyPose, 63, 7, T), transl = rows(r.transl, 3, 80, T);
  if (!globalOrient || !bodyPose || !transl) return null;
  const f = r.impactFrame;
  return { fps: r.fps as number, globalOrient, bodyPose, transl, impactFrame: typeof f === 'number' && Number.isInteger(f) && f >= 0 && f < T ? f : null };
}

/** Who may see GVHMR output: the Net Lab switch is on AND the person is on the list. Both are server settings; neither is in the browser's bundle. */
export function gvhmrAllowed(userId: string | null | undefined, env: Record<string, string | undefined> = process.env): boolean {
  if (!userId || env.NETLAB_GVHMR_ENABLED !== 'true' || env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED !== 'true') return false;
  return (env.NETLAB_GVHMR_USER_IDS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).includes(userId.toLowerCase());
}
