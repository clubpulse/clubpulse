/**
 * The one in-browser body reader for live camera, Fielding and clip reads: RTMDet (person) finds people, RTMPose-m reads the one being followed.
 * The detector runs on the first frame, every DETECT_EVERY frames after that, and whenever the last read gave no usable body; in between the
 * person's box comes from their own joints. One person is followed: the box is re-found only near where it was, at about the same size, so a
 * bystander walking past is never taken. Who that person is is not decided by the first frame: people are followed from detector run to
 * detector run, and the one taken is a whole standing person (shoulders, hips and legs read) who moves. A face on a poster, a head-sized box
 * against the top edge, or something that never moves is not a batter. Lost, or read as less than a whole person, for over half a second: the
 * lock is dropped and the whole picture is searched again. Nothing leaves the device. There is no other pose model here to fall back to.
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

/** Seconds lost, or read as less than a whole person, before the lock is dropped and the whole picture is searched */
export const REACQUIRE_S = 0.5;
/** A person's box is at least this much taller than wide; a head-only box is about square */
export const MIN_ASPECT = 1.1;
/** A box this short (share of the picture) touching the top this close (share) is a poster or a sign, not a batter */
const TOP_EDGE = 0.06;
const TOP_EDGE_MAX_H = 0.25;
/** How far, in body heights, a person must have moved over the detector runs to count as moving */
const MOVE_FULL = 0.6;

/** False for a box that cannot be a standing person: about square or wider, or small and against the top edge. */
export function plausiblePerson(b: Box, frame: Frame): boolean {
  if (b.w <= 0 || b.h <= 0 || b.h / b.w < MIN_ASPECT) return false;
  return !(b.y <= TOP_EDGE * frame.height && b.h < TOP_EDGE_MAX_H * frame.height);
}

type Track = { box: Box; hits: number; travel: number; missed: number };

const overlap = (a: Box, b: Box) => {
  const w = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), h = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  return (w * h) / (a.w * a.h + b.w * b.h - w * h || 1);
};

/**
 * Follows everybody the detector finds from run to run, so who is the batter can be judged on how they behave, not on one frame:
 * seen often, a plausible person's shape, a fair size, near the middle, and moving. Pure and deterministic.
 */
export class PersonTracker {
  private tracks: Track[] = [];

  reset(): void { this.tracks = []; }

  update(dets: Detection[]): void {
    const taken = new Set<Track>();
    for (const t of this.tracks) t.missed += 1;
    for (const d of [...dets].sort((a, b) => a.box.x - b.box.x || a.box.y - b.box.y)) {
      const c = centre(d.box);
      let best: Track | null = null, bestD = Infinity;
      for (const t of this.tracks) {
        if (taken.has(t)) continue;
        const tc = centre(t.box);
        const gap = Math.hypot(c.x - tc.x, c.y - tc.y) / Math.max(1, t.box.h);
        if (gap <= 1 && gap < bestD) { best = t; bestD = gap; }
      }
      if (best) {
        best.travel += bestD * best.box.h + Math.abs(d.box.h - best.box.h);
        best.box = d.box; best.hits += 1; best.missed = 0; taken.add(best);
      } else this.tracks.push({ box: d.box, hits: 1, travel: 0, missed: 0 });
    }
    this.tracks = this.tracks.filter((t) => t.missed <= 4);
  }

  /** Best first. Skips boxes that cannot be a person and any that overlap one in `blocked` (already read as not a whole person). */
  rank(frame: Frame, blocked: Box[] = []): Box[] {
    return this.tracks
      .filter((t) => t.missed === 0 && plausiblePerson(t.box, frame) && !blocked.some((b) => overlap(b, t.box) > 0.5))
      .map((t) => {
        const moved = t.hits < 3 ? 0.5 : Math.min(1, t.travel / Math.max(1, t.box.h) / MOVE_FULL);
        const mid = 1 - Math.min(1, Math.abs(centre(t.box).x / frame.width - 0.5));
        const score = (0.3 + 0.7 * Math.min(1, t.hits / 4)) * (0.25 + 0.75 * moved) * (0.3 + 0.7 * Math.sqrt(Math.min(1, t.box.h / (0.5 * frame.height)))) * (0.5 + 0.5 * mid);
        return { t, score };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.t.box);
  }
}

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
  dets = dets.filter((d) => plausiblePerson(d.box, frame));
  if (dets.length === 0) return null;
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
  private readonly tracker = new PersonTracker();
  private blocked: Box[] = [];
  private weakSince: number | null = null;

  constructor(private readonly parts: RtmParts) {}

  static async create(): Promise<RtmLandmarker> {
    const detector = await loadPersonDetector();
    try { return new RtmLandmarker({ detector, pose: await loadPoseBackend() }); } catch (err) { detector.close(); throw err; }
  }

  get engine(): string { return this.parts.pose.engine ?? ''; }

  /** Forget who was being followed: a new clip, or the camera was pointed somewhere else. */
  reset(): void { this.box = null; this.since = Number.POSITIVE_INFINITY; this.people = 0; this.tracker.reset(); this.blocked = []; this.weakSince = null; }

  /** The body in this picture, as at most one pose in the same shape the old reader gave (so the callers are unchanged). */
  async detect(source: Source): Promise<RtmResult> {
    const t0 = performance.now();
    const frame = sizeOf(source);
    if (this.closed || frame.width <= 0 || frame.height <= 0) return { landmarks: [], people: 0 };
    const video = source as HTMLVideoElement;
    const now = 'currentTime' in source ? source.currentTime : performance.now() / 1000;
    if (!this.box || this.since >= DETECT_EVERY) {
      const dets = await this.parts.detector.detect(video);
      this.people = dets.length;
      this.tracker.update(dets);
      if (this.box) this.box = pickPerson(dets, this.box, frame);
      this.since = 0;
      // No lock (the start, or it was dropped): the whole picture is searched, best candidate first, and only a whole person is taken
      if (!this.box) this.box = await this.acquire(video, frame);
    }
    let out: NormalizedLandmark[][] = [];
    if (this.box) {
      const lm = await this.parts.pose.read(video, this.box, null, frame);
      this.since += 1;
      const whole = lm !== null && usablePose(lm);
      const next = lm && whole ? boxFromJoints(lm, frame) : null;
      if (lm && next) { out = [lm.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0, visibility: p.visibility }))]; this.box = next; this.weakSince = null; }
      else {
        // Less than a whole person in the box: look again next frame. Over half a second of that and this box is no longer trusted at all.
        if (lm && !whole) this.blocked = [...this.blocked.slice(-5), this.box];
        this.weakSince ??= now;
        this.box = null; this.since = Number.POSITIVE_INFINITY;
        if (now - this.weakSince > REACQUIRE_S) { this.weakSince = null; this.tracker.reset(); }
      }
    }
    this.lastMs = performance.now() - t0;
    return { landmarks: out, people: this.people };
  }

  /** The best candidate that reads as a whole person. At most three are read, so a crowd does not cost a frame each. */
  private async acquire(video: HTMLVideoElement, frame: Frame): Promise<Box | null> {
    for (const box of this.tracker.rank(frame, this.blocked).slice(0, 3)) {
      const lm = await this.parts.pose.read(video, box, null, frame);
      if (lm && usablePose(lm)) return box;
      this.blocked = [...this.blocked.slice(-5), box];
    }
    return null;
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
