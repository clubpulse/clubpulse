/**
 * Follows people through a clip. Pure TypeScript, no browser or model code: the detector hands it boxes
 * (pixels of the displayed frame) every few frames, and it keeps one id per person between them.
 * Matching is in two passes, ByteTrack style: confident boxes first, then weak ones for tracks still
 * unmatched, so a person half hidden by the bowler's arm keeps the same id instead of getting a new one.
 * A track that goes unseen is kept for a while (`maxLost` seconds) and moves on its last velocity.
 */

export type Box = { x: number; y: number; w: number; h: number };
export type Detection = { box: Box; score: number };

export type TrackPoint = { t: number; box: Box; seen: boolean; score: number };
export type Track = {
  id: number;
  points: TrackPoint[];
  /** Pixels per second of the box centre, as last measured */
  vx: number;
  vy: number;
  lastSeen: number;
};

export type TrackerOptions = {
  /** At or above this a detection is a confident one (first pass) */
  high?: number;
  /** Below this a detection is ignored */
  low?: number;
  /** Minimum overlap to match a box to a track */
  iou?: number;
  /** Seconds a track survives unseen */
  maxLost?: number;
};

export function iou(a: Box, b: Box): number {
  const x1 = Math.max(a.x, b.x), y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.w, b.x + b.w), y2 = Math.min(a.y + a.h, b.y + b.h);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.w * a.h + b.w * b.h - inter;
  return union > 0 ? inter / union : 0;
}

export const centre = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Where a track's box should be at time t, from its last position and velocity */
function predict(track: Track, t: number): Box {
  const last = track.points[track.points.length - 1].box;
  const dt = Math.min(t - track.points[track.points.length - 1].t, 1);
  return { ...last, x: last.x + track.vx * dt, y: last.y + track.vy * dt };
}

export class PlayerTracker {
  readonly tracks: Track[] = [];
  private nextId = 1;
  private readonly high: number;
  private readonly low: number;
  private readonly minIou: number;
  private readonly maxLost: number;

  constructor(options: TrackerOptions = {}) {
    this.high = options.high ?? 0.4;
    this.low = options.low ?? 0.15;
    this.minIou = options.iou ?? 0.2;
    this.maxLost = options.maxLost ?? 2;
  }

  /** Feed the detections for the frame at time t (seconds). Returns the tracks seen in it. */
  update(t: number, detections: Detection[]): Track[] {
    const usable = detections.filter((d) => d.score >= this.low && d.box.w > 0 && d.box.h > 0);
    const strong = usable.filter((d) => d.score >= this.high);
    const weak = usable.filter((d) => d.score < this.high);
    const live = this.tracks.filter((tr) => t - tr.lastSeen <= this.maxLost);
    const matched = new Set<Track>();
    const seen: Track[] = [];

    const pass = (dets: Detection[], tracks: Track[]) => {
      const pairs: { track: Track; det: Detection; score: number }[] = [];
      for (const tr of tracks) for (const det of dets) {
        const s = iou(predict(tr, t), det.box);
        if (s >= this.minIou) pairs.push({ track: tr, det, score: s });
      }
      pairs.sort((a, b) => b.score - a.score);
      const usedDets = new Set<Detection>();
      for (const p of pairs) {
        if (matched.has(p.track) || usedDets.has(p.det)) continue;
        matched.add(p.track);
        usedDets.add(p.det);
        this.add(p.track, t, p.det.box, true, p.det.score);
        seen.push(p.track);
      }
      return dets.filter((d) => !usedDets.has(d));
    };

    const leftover = pass(strong, live);
    pass(weak, live.filter((tr) => !matched.has(tr)));
    // Only a confident, unmatched box starts a new person
    for (const det of leftover) {
      const track: Track = { id: this.nextId++, points: [], vx: 0, vy: 0, lastSeen: t };
      this.add(track, t, det.box, true, det.score);
      this.tracks.push(track);
      seen.push(track);
    }
    // Unseen tracks coast on their last velocity, flagged as not seen
    for (const tr of live) {
      if (matched.has(tr)) continue;
      this.coast(tr, t);
    }
    return seen;
  }

  private add(track: Track, t: number, box: Box, seen: boolean, score: number) {
    const prev = track.points[track.points.length - 1];
    if (prev && t > prev.t && prev.seen) {
      const dt = t - prev.t;
      const a = centre(prev.box), b = centre(box);
      const k = 0.5;
      track.vx = (1 - k) * track.vx + k * ((b.x - a.x) / dt);
      track.vy = (1 - k) * track.vy + k * ((b.y - a.y) / dt);
    }
    track.points.push({ t, box, seen, score });
    if (seen) track.lastSeen = t;
  }

  private coast(track: Track, t: number) {
    this.add(track, t, predict(track, t), false, 0);
  }
}
