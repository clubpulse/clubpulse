// The batter's body keypoints for one ball, read on the tracker service (RTMDet finds the batter, RTMPose reads 17 points, Apache-2.0)
// and stored privately next to the clip. The replay never computes pose on a device: it reads this file.
// Pure and browser-safe: the parser, the layout mapping and the merge into a replay reading are tested in src/__tests__/netlab-clip-pose.test.ts.
import { calibrationFor, mapCoco17, type Keypoint } from '@/lib/analysis/rtmw-decode';
import { detectView } from '@/lib/analysis/pose-metrics';
import { readBat } from './bat';
import { impactStill } from './events';
import type { PoseSample, ReplayAnalysis } from './types';

export const CLIP_POSE_VERSION = 1;
const MAX_FRAMES = 1200;
const POINTS = 17;

/** One sampled moment. `kp` is 17 [x, y, score] triples in COCO order, x and y as fractions of the frame (y down), or null when nobody was found. */
export type ClipPoseFrame = { i: number; t: number; kp: Array<[number, number, number]> | null };

export type ClipPose = {
  version: number;
  /** Model names and versions that made it, for the record. */
  models: Record<string, string>;
  /** Sampled frames per second, and the clip's own. */
  fps: number;
  sourceFps: number;
  width: number;
  height: number;
  frames: ClipPoseFrame[];
};

/** The private bucket for keypoints. No storage policy exists for it: only the server (service role) reads or writes it, never a player or a phone. */
export const POSE_BUCKET = 'net-lab-pose';

/** Where a ball's keypoints live in that bucket: the clip's own path, so deleting a ball can find them. */
export const posePathFor = (clipPath: string): string => `${clipPath}.json`;

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Accept a pose document, or null when it is not the contract. Bad frames are dropped, never repaired. */
export function parseClipPose(raw: unknown): ClipPose | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.version !== CLIP_POSE_VERSION || !num(r.fps) || r.fps <= 0 || !num(r.width) || !num(r.height) || r.width <= 0 || r.height <= 0) return null;
  if (!Array.isArray(r.frames) || r.frames.length > MAX_FRAMES) return null;
  const frames: ClipPoseFrame[] = [];
  for (const f of r.frames) {
    if (!f || typeof f !== 'object') continue;
    const row = f as Record<string, unknown>;
    if (!num(row.i) || !num(row.t) || row.t < 0) continue;
    if (row.kp === null) { frames.push({ i: row.i, t: row.t, kp: null }); continue; }
    if (!Array.isArray(row.kp) || row.kp.length !== POINTS) continue;
    const kp: Array<[number, number, number]> = [];
    for (const p of row.kp) {
      if (!Array.isArray(p) || p.length !== 3 || !p.every(num)) break;
      kp.push([p[0], p[1], p[2]]);
    }
    if (kp.length === POINTS) frames.push({ i: row.i, t: row.t, kp });
  }
  if (!frames.some((f) => f.kp)) return null;
  const models = r.models && typeof r.models === 'object' ? Object.fromEntries(Object.entries(r.models).filter(([, v]) => typeof v === 'string')) as Record<string, string> : {};
  return { version: CLIP_POSE_VERSION, models, fps: r.fps, sourceFps: num(r.sourceFps) ? r.sourceFps : r.fps, width: r.width, height: r.height, frames };
}

/** The stored keypoints as the 33-point layout the replay's bat and measures read. Points RTMPose cannot give stay missing (visibility 0). */
/** Under this raw score a joint is not drawn or used, the same line the server's smoothing and collapse guard use (netlab smooth.py SURE). */
export const DRAW_MIN_SCORE = 0.3;
/** COCO shoulders, elbows and hips: if any is under the line the frame is held, not drawn. */
const CORE_ARM = [5, 6, 7, 8, 11, 12];

export function poseSamples(doc: ClipPose): PoseSample[] {
  // Only rtmpose-m has a (provisional) score calibration. A far batter is read with rtmpose-x; its scores are put through the same curve until one is fitted
  // on real clips, so the confidence gates stay as strict as for m and are not loosened by an unfitted model.
  const name = 'rtmpose-m';
  const calibration = calibrationFor(name);
  const out: PoseSample[] = [];
  for (const f of doc.frames) {
    if (!f.kp) continue;
    // A frame whose shoulders, elbows or hips are under the line is a blurred one (a fast zoom): it is left out, so the drawing holds the last clean pose
    if (CORE_ARM.some((i) => (f.kp![i]?.[2] ?? 0) < DRAW_MIN_SCORE)) continue;
    // Any other joint under the line is not drawn at all
    const points: Keypoint[] = f.kp.map(([x, y, score]) => ({ x, y, score: score >= DRAW_MIN_SCORE ? score : 0 }));
    out.push({ t: f.t, lm: mapCoco17(points, name, calibration) });
  }
  return out;
}

/** Adds the stored pose to a ball reading: the body, the front-on or side-on view from the stance, and the impact moment from the bat. */
export function withPose(a: ReplayAnalysis, doc: ClipPose | null): ReplayAnalysis {
  const pose = doc ? poseSamples(doc) : [];
  if (pose.length === 0) return { ...a, pose: [], view: null };
  const w = a.width, h = a.height;
  const view = pose.length >= 6 ? (() => { const v = detectView(pose.map((p) => p.lm), w, h); return { view: v.view, confident: v.confident }; })() : null;
  const events = { ...a.events };
  const bat = readBat(pose, null, w, h);
  if (bat.ok) {
    const still = impactStill(a.ball, bat.lines, events.bounceT, w / h);
    events.impactT = still ? still.t : null;
    events.impactKind = still?.kind;
  }
  return { ...a, pose, view, events };
}
