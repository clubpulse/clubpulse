/**
 * The one in-browser body reader for live camera, Fielding and clip reads: RTMDet (person) finds people, RTMPose-m reads the one being followed.
 * The detector runs on the first frame, every DETECT_EVERY frames after that, and whenever the last read gave no usable body; in between the
 * person's box comes from their own joints. One person is followed: the box is re-found only near where it was, at about the same size, so a
 * bystander walking past is never taken. Nothing leaves the device. There is no other pose model here to fall back to.
 */
import type { Box, Detection } from '@/lib/analysis/player-track';
import { poseBox, usablePose, type Frame } from '@/lib/analysis/crop-map';
import { loadPersonDetector, loadPoseBackend, type PersonDetector, type PoseBackend } from '@/lib/analysis/far-pipeline';
import type { Landmark } from '@/lib/analysis/pose-metrics';

export type NormalizedLandmark = { x: number; y: number; z: number; visibility?: number };
export type RtmResult = { landmarks: NormalizedLandmark[][]; people: number };

/** Run the person detector every this many frames; the joints carry the box in between */
export const DETECT_EVERY = 8;
/** A person is the same one when their centre is within this many body heights of the last box */
export const REJOIN_HEIGHTS = 1.5;
/** ...and their height is within this range of the last one */
export const SIZE_RATIO = [0.6, 1.6] as const;
/** The box from the joints is grown by this share each way before it is used as the next crop */
const GROW = 0.15;

const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/**
 * Which detected person to follow. With a last box: the nearest one that is also about the same size, or none (the person left or was lost).
 * Without one: the biggest person near the middle of the frame, which is the one being filmed.
 */
export function pickPerson(dets: Detection[], last: Box | null, frame: Frame): Box | null {
  if (dets.length === 0) return null;
  if (last) {
    const c = centre(last);
    const near = dets
      .filter((d) => d.box.h / last.h >= SIZE_RATIO[0] && d.box.h / last.h <= SIZE_RATIO[1])
      .map((d) => ({ d, gap: Math.hypot(centre(d.box).x - c.x, centre(d.box).y - c.y) / Math.max(last.h, 1) }))
      .filter((x) => x.gap <= REJOIN_HEIGHTS)
      .sort((a, b) => a.gap - b.gap || b.d.score - a.d.score);
    return near[0]?.d.box ?? null;
  }
  const middle = (b: Box) => {
    const c = centre(b);
    return 1 - Math.min(1, Math.hypot(c.x / frame.width - 0.5, c.y / frame.height - 0.5) * 1.4);
  };
  return dets.map((d) => ({ d, v: d.box.h * (0.45 + middle(d.box)) * (0.5 + d.score) })).sort((a, b) => b.v - a.v)[0].d.box;
}

/** The next box from a body's own joints, grown a little and kept inside the frame; null when too few joints are clear to trust it. */
export function boxFromJoints(lm: Landmark[], frame: Frame): Box | null {
  const b = poseBox(lm, frame, 0.3);
  if (!b || !usablePose(lm)) return null;
  const gx = b.w * GROW, gy = b.h * GROW;
  const x = Math.max(0, b.x - gx), y = Math.max(0, b.y - gy);
  return { x, y, w: Math.min(frame.width, b.x + b.w + gx) - x, h: Math.min(frame.height, b.y + b.h + gy) - y };
}

type Source = HTMLVideoElement | HTMLCanvasElement;
const sizeOf = (s: Source): Frame => ('videoWidth' in s ? { width: s.videoWidth, height: s.videoHeight } : { width: s.width, height: s.height });

export type RtmParts = { detector: Pick<PersonDetector, 'detect' | 'close' | 'engine'>; pose: Pick<PoseBackend, 'read' | 'close' | 'engine'> };

export class RtmLandmarker {
  /** Milliseconds the last read took, for the "can this device keep up" check */
  lastMs = 0;
  /** People the detector saw the last time it ran */
  people = 0;
  private box: Box | null = null;
  private since = Number.POSITIVE_INFINITY;
  private closed = false;

  constructor(private readonly parts: RtmParts) {}

  static async create(): Promise<RtmLandmarker> {
    const detector = await loadPersonDetector();
    try { return new RtmLandmarker({ detector, pose: await loadPoseBackend() }); } catch (err) { detector.close(); throw err; }
  }

  get engine(): string { return this.parts.pose.engine ?? ''; }

  /** Forget who was being followed: a new clip, or the camera was pointed somewhere else. */
  reset(): void { this.box = null; this.since = Number.POSITIVE_INFINITY; this.people = 0; }

  /** The body in this picture, as at most one pose in the same shape the old reader gave (so the callers are unchanged). */
  async detect(source: Source): Promise<RtmResult> {
    const t0 = performance.now();
    const frame = sizeOf(source);
    if (this.closed || frame.width <= 0 || frame.height <= 0) return { landmarks: [], people: 0 };
    const video = source as HTMLVideoElement;
    if (!this.box || this.since >= DETECT_EVERY) {
      const dets = await this.parts.detector.detect(video);
      this.people = dets.length;
      this.box = pickPerson(dets, this.box, frame);
      this.since = 0;
    }
    let out: NormalizedLandmark[][] = [];
    if (this.box) {
      const lm = await this.parts.pose.read(video, this.box, null, frame);
      this.since += 1;
      const next = lm ? boxFromJoints(lm, frame) : null;
      if (lm && next) { out = [lm.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0, visibility: p.visibility }))]; this.box = next; }
      else { this.box = null; this.since = Number.POSITIVE_INFINITY; }
    }
    this.lastMs = performance.now() - t0;
    return { landmarks: out, people: this.people };
  }

  close(): void {
    this.closed = true;
    this.parts.detector.close();
    this.parts.pose.close();
  }
}

/** A device keeps up with the live camera when its median read is under this many milliseconds (about 9 a second). */
export const LIVE_BUDGET_MS = 110;
/** How many reads are timed before that is decided */
export const LIVE_SAMPLE = 20;

export function keepsUp(ms: number[], budget = LIVE_BUDGET_MS, sample = LIVE_SAMPLE): boolean | null {
  if (ms.length < sample) return null;
  const sorted = [...ms].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] <= budget;
}
