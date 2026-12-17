// Pure. Reads an uploaded clip's own pose frames to decide Bowling or Batting and Right- or Left-handed, so the
// player does not set them before uploading. The same frames always give the same answer. When the frames do not
// make it clear, the answer falls back to what the player already has (their saved choice), never a silent guess.
// Scoring maths is untouched; this only decides which settings the clip is scored with.

import { L, MIN_VISIBILITY, type Hand, type Landmark, type Mode } from './pose-metrics';

export type AutoSource = 'auto' | 'profile';
export type ClipAuto = { mode: Mode; modeSource: AutoSource; hand: Hand; handSource: AutoSource };

/** Every threshold in one place. Distances are in shoulder widths, so they do not depend on how far the camera was. */
export const CLIP_AUTO = {
  minFrames: 8,
  /** Two-handed hold: the wrists are no further apart than this */
  gripApart: 0.9,
  /** Share of readable frames with the wrists together for the clip to be a bat swing */
  gripShare: 0.5,
  /** A bowling arm is raised when its wrist is this far above the shoulder line */
  overheadRise: 0.9,
  /** Frames the arm must be raised, as a share of readable frames, for an overhead action */
  overheadShare: 0.04,
  /** Batting hand: the wrists must differ in height by at least this for the top hand to be clear */
  topHandGap: 0.12,
  /** Bowling hand: the higher arm must beat the other by at least this */
  armMargin: 0.25,
} as const;

type Pose = { lw: Landmark; rw: Landmark; ls: Landmark; rs: Landmark; width: number };

const seen = (p: Landmark | undefined): p is Landmark => !!p && (p.visibility ?? 1) >= MIN_VISIBILITY && Number.isFinite(p.x) && Number.isFinite(p.y);

function readable(frames: Landmark[][], w: number, h: number): Pose[] {
  const out: Pose[] = [];
  for (const f of frames) {
    if (!f || f.length < 17) continue;
    const ls = f[L.lShoulder], rs = f[L.rShoulder], lw = f[L.lWrist], rw = f[L.rWrist];
    if (!seen(ls) || !seen(rs) || !seen(lw) || !seen(rw)) continue;
    const width = Math.hypot((ls.x - rs.x) * w, (ls.y - rs.y) * h);
    if (width < 4) continue;
    out.push({ lw, rw, ls, rs, width });
  }
  return out;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** How far a wrist sits above the shoulder line, in shoulder widths (positive is above) */
const rise = (wrist: Landmark, shoulder: Landmark, width: number, h: number) => ((shoulder.y - wrist.y) * h) / width;

/** Bowling or batting from the shape of the arms, or null when the frames do not say. */
export function detectMode(frames: Landmark[][], w: number, h: number): Mode | null {
  const poses = readable(frames, w, h);
  if (poses.length < CLIP_AUTO.minFrames) return null;
  const together = poses.filter((p) => Math.hypot((p.lw.x - p.rw.x) * w, (p.lw.y - p.rw.y) * h) / p.width <= CLIP_AUTO.gripApart).length / poses.length;
  const overhead = poses.filter((p) => rise(p.lw, p.ls, p.width, h) >= CLIP_AUTO.overheadRise || rise(p.rw, p.rs, p.width, h) >= CLIP_AUTO.overheadRise).length / poses.length;
  // Hands on the bat for most of the clip is a batter. An arm circling overhead, with the hands mostly apart, is a bowler.
  if (together >= CLIP_AUTO.gripShare && overhead < 0.5) return 'batting';
  if (overhead >= CLIP_AUTO.overheadShare && together < CLIP_AUTO.gripShare) return 'bowling';
  return null;
}

/** The bowling arm, or the batter's hand, from the same frames, or null when the two sides are too close to call. */
export function detectHand(frames: Landmark[][], w: number, h: number, mode: Mode): Hand | null {
  const poses = readable(frames, w, h);
  if (poses.length < CLIP_AUTO.minFrames) return null;
  if (mode === 'bowling') {
    // The bowling arm is the one that goes highest: its peak above the shoulder line.
    const peak = (pick: (p: Pose) => number) => Math.max(...poses.map(pick));
    const left = peak((p) => rise(p.lw, p.ls, p.width, h));
    const right = peak((p) => rise(p.rw, p.rs, p.width, h));
    if (Math.abs(right - left) < CLIP_AUTO.armMargin) return null;
    return right > left ? 'right' : 'left';
  }
  // Batting: with both hands on the bat, the top hand is the lead hand. A right-hander's top hand is the left, and it
  // rides higher in the stance and backlift. Judged on the frames with the hands together.
  const held = poses.filter((p) => Math.hypot((p.lw.x - p.rw.x) * w, (p.lw.y - p.rw.y) * h) / p.width <= CLIP_AUTO.gripApart);
  if (held.length < CLIP_AUTO.minFrames) return null;
  const gap = median(held.map((p) => ((p.rw.y - p.lw.y) * h) / p.width));
  if (Math.abs(gap) < CLIP_AUTO.topHandGap) return null;
  return gap > 0 ? 'right' : 'left';
}

/** Mode and hand for a clip, each falling back to the player's own saved choice when the frames are unclear. */
export function autoDetectClip(frames: Landmark[][], w: number, h: number, profile: { mode: Mode; hand: Hand }): ClipAuto {
  const m = detectMode(frames, w, h);
  const mode = m ?? profile.mode;
  const hd = detectHand(frames, w, h, mode);
  return { mode, modeSource: m ? 'auto' : 'profile', hand: hd ?? profile.hand, handSource: hd ? 'auto' : 'profile' };
}

export const modeLabel = (m: Mode) => (m === 'batting' ? 'Batting' : 'Bowling');
export const handLabel = (h: Hand) => (h === 'right' ? 'Right-handed' : 'Left-handed');
export const otherMode = (m: Mode): Mode => (m === 'batting' ? 'bowling' : 'batting');
export const otherHand = (h: Hand): Hand => (h === 'right' ? 'left' : 'right');
