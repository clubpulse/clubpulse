// The bat's line per frame, from the hand/wrist and forearm points. The bat itself is not seen by the pose model, so this is an
// estimate: the forearm axis (elbows to wrists) carried on past the hands by the length of a bat. It is drawn only where the
// forearm points are readable; the face end is drawn only when every point is sure. Otherwise the screen says the bat is not clear.
import { L, type Landmark } from '@/lib/analysis/pose-metrics';
import { BAT_MIN_SAMPLES, BAT_NOT_CLEAR, BAT_WINDOW_S, JOINT_GATE, jointOk } from './confidence';
import { trailAlpha } from './geometry';
import type { PoseSample, Pt } from './types';

/** A bat is about three times the length of a forearm (about 85 cm against 27 cm). */
export const BAT_TO_FOREARM = 3.1;
/** The face end is shown only above this joint confidence. */
export const FACE_GATE = 0.8;
/** A forearm shorter than this share of the frame height is too small or too foreshortened to give a direction. */
export const MIN_FOREARM = 0.025;

export type BatLine = {
  hands: Pt; tip: Pt; conf: number; faceEnd: boolean; t: number;
  /** True only for a line measured from the picture (bat-line.ts). The forearm estimate here is a guess and leaves it unset. */
  measured?: boolean;
};

/**
 * `w` and `h` are the frame's pixel size: the direction must be worked out in pixels, not in the 0 to 1 picture,
 * or a wide frame would tilt every bat.
 */
export function batLine(lm: Landmark[] | undefined, w: number, h: number, t = 0): BatLine | null {
  const ids = [L.lElbow, L.rElbow, L.lWrist, L.rWrist];
  if (!lm || !jointOk(lm, ...ids)) return null;
  const px = (i: number) => ({ x: lm[i].x * w, y: lm[i].y * h });
  const e = { x: (px(L.lElbow).x + px(L.rElbow).x) / 2, y: (px(L.lElbow).y + px(L.rElbow).y) / 2 };
  const wr = { x: (px(L.lWrist).x + px(L.rWrist).x) / 2, y: (px(L.lWrist).y + px(L.rWrist).y) / 2 };
  const len = Math.hypot(wr.x - e.x, wr.y - e.y);
  if (len < MIN_FOREARM * h) return null;
  const tip = { x: wr.x + ((wr.x - e.x) / len) * len * BAT_TO_FOREARM, y: wr.y + ((wr.y - e.y) / len) * len * BAT_TO_FOREARM };
  const conf = Math.min(...ids.map((i) => lm[i].visibility ?? 0));
  return { hands: { x: wr.x / w, y: wr.y / h }, tip: { x: tip.x / w, y: tip.y / h }, conf, faceEnd: conf >= FACE_GATE, t };
}

export type BatRead = { ok: true; lines: BatLine[] } | { ok: false; why: string };

/** The bat lines around impact, or the plain reason there are none. `impactT` null means the clip's whole length is read. */
export function readBat(pose: PoseSample[], impactT: number | null, w: number, h: number): BatRead {
  const lines: BatLine[] = [];
  for (const p of pose) {
    if (impactT != null && Math.abs(p.t - impactT) > BAT_WINDOW_S + 0.4) continue;
    const l = batLine(p.lm, w, h, p.t);
    if (l) lines.push(l);
  }
  const near = impactT == null ? lines : lines.filter((l) => Math.abs(l.t - impactT) <= BAT_WINDOW_S);
  if (near.length < BAT_MIN_SAMPLES) return { ok: false, why: BAT_NOT_CLEAR };
  return { ok: true, lines };
}

export type TrailPiece = { from: Pt; to: Pt; alpha: number };

/** The swing as a fading trail of the bat's tip, newest brightest, up to `life` seconds behind time t. Never past t, so it ends where the clip is. */
export function batTrail(lines: BatLine[], t: number, life = 0.35): TrailPiece[] {
  const recent = lines.filter((l) => l.t <= t && t - l.t <= life);
  const out: TrailPiece[] = [];
  for (let i = 1; i < recent.length; i++) {
    const a = recent[i - 1], b = recent[i];
    if (b.t - a.t > 0.2) continue;
    out.push({ from: a.tip, to: b.tip, alpha: trailAlpha(t - b.t, life) });
  }
  return out;
}

export { JOINT_GATE };
