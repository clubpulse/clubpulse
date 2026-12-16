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
  /** The frame where the ball left the bowler's hand, when the tracker found it. With the impact frame it times the whole replay. */
  releaseFrame: number | null;
  /** Where the motion came from: GVHMR's 3D read of this ball's clip, or poses built from this ball's own 2D keypoints (approximate) */
  source: 'gvhmr' | 'keypoints';
  /** T x 3: which way the bat points from the top hand toward the blade, in the motion's own world. Only the keypoint fallback has it; GVHMR has no bat and the bat follows the hands. */
  bat: number[][] | null;
  /** T x 3: where the two hands meet on the handle, from the middle of the shoulders, in the motion's own world (metres). Only the keypoint fallback has it. */
  grip: number[][] | null;
};

/** COCO order. x and y are fractions of the frame (x to the right, y DOWN), the way the pose model reports them. */
export const KEY_NAMES = ['nose', 'leftShoulder', 'rightShoulder', 'leftElbow', 'rightElbow', 'leftWrist', 'rightWrist', 'leftHip', 'rightHip', 'leftKnee', 'rightKnee', 'leftAnkle', 'rightAnkle'] as const;
export type KeyName = (typeof KEY_NAMES)[number];
export type KeyPoint = { x: number; y: number; c: number };
export type KeyStage = 'stance' | 'backlift' | 'impact' | 'finish';
/** One ball's 2D pose at the four moments that matter. Which way the batter faces comes from the hand, so it is not in here. */
export type KeyPose = {
  fps: number;
  /** frame width over frame height, so a sideways step and an upward one are measured in the same units */
  aspect: number;
  releaseFrame: number | null;
  stages: { stage: KeyStage; frame: number; pts: Record<KeyName, KeyPoint> }[];
};
export const KEY_STAGES: KeyStage[] = ['stance', 'backlift', 'impact', 'finish'];

/** Accept key poses in the shape the tracker sends: all four stages, frames in order, every point finite and in the picture, enough confident points. Else null. */
export function parseKeyPose(raw: unknown): KeyPose | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!finite(r.fps, 240) || (r.fps as number) < 5 || !Array.isArray(r.stages) || r.stages.length !== KEY_STAGES.length) return null;
  const stages: KeyPose['stages'] = [];
  let last = -1;
  for (let i = 0; i < KEY_STAGES.length; i++) {
    const st = r.stages[i] as Record<string, unknown> | null;
    if (!st || st.stage !== KEY_STAGES[i] || typeof st.frame !== 'number' || !Number.isInteger(st.frame) || st.frame < 0 || st.frame > MAX_FRAMES || st.frame < last) return null;
    last = st.frame;
    const pts = st.pts as Record<string, unknown> | null;
    if (!pts || typeof pts !== 'object') return null;
    const out = {} as Record<KeyName, KeyPoint>;
    let sure = 0;
    for (const k of KEY_NAMES) {
      const p = pts[k] as Record<string, unknown> | undefined;
      if (!p || !finite(p.x, 2) || !finite(p.y, 2) || !finite(p.c, 1) || (p.c as number) < 0) return null;
      out[k] = { x: p.x as number, y: p.y as number, c: p.c as number };
      if ((p.c as number) >= 0.3) sure++;
    }
    if (sure < 9) return null;
    stages.push({ stage: KEY_STAGES[i], frame: st.frame, pts: out });
  }
  if (!finite(r.aspect, 6) || (r.aspect as number) < 0.2) return null;
  const rel = r.releaseFrame;
  const releaseFrame = typeof rel === 'number' && Number.isInteger(rel) && rel >= 0 && rel <= stages[0].frame + MAX_FRAMES ? rel : null;
  return { fps: r.fps as number, aspect: r.aspect as number, releaseFrame, stages };
}

/** What one ball can carry for the replay: GVHMR's body, or key poses when GVHMR failed. Both come from that ball's own clip. */
export type BallMotion = { body: BodyMotion | null; keys: KeyPose | null };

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
  const idx = (f: unknown) => (typeof f === 'number' && Number.isInteger(f) && f >= 0 && f < T ? f : null);
  const impactFrame = idx(r.impactFrame), releaseFrame = idx(r.releaseFrame);
  // the ball is released before it is hit; a payload that says otherwise has its two frames wrong, so neither is used
  const ordered = impactFrame != null && releaseFrame != null && releaseFrame >= impactFrame;
  return {
    fps: r.fps as number, globalOrient, bodyPose, transl,
    impactFrame: ordered ? null : impactFrame, releaseFrame: ordered ? null : releaseFrame,
    source: r.source === 'keypoints' ? 'keypoints' : 'gvhmr',
    bat: rows(r.bat, 3, 1.5, T),
    grip: rows(r.grip, 3, 1.5, T),
  };
}

/** Who may see GVHMR output: the Net Lab switch is on AND the person is on the list. Both are server settings; neither is in the browser's bundle. */
export function gvhmrAllowed(userId: string | null | undefined, env: Record<string, string | undefined> = process.env): boolean {
  if (!userId || env.NETLAB_GVHMR_ENABLED !== 'true' || env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED !== 'true') return false;
  return (env.NETLAB_GVHMR_USER_IDS ?? '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).includes(userId.toLowerCase());
}
