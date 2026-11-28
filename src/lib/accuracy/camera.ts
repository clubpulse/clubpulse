import type { PoseFrame } from '../action-change/types';

/** A cricket pitch is 20.12 m between the stumps and the popping crease is 2.64 m wide. */
export const PITCH_METRES = 20.12;
export const CREASE_METRES = 2.64;

/** What the picture shows of the pitch: the length of the stump-to-stump line and of the crease line, in pixels. */
export type StumpsView = { pitchPx: number; creasePx: number };

export type CameraEstimate = {
  /** Angle between the pitch direction and the picture plane: 0 is square on (side-on), 90 is looking straight down the pitch. */
  yawDegrees: number;
  /** Metres per pixel across the picture. */
  metresPerPixel: number;
  /** Metres per pixel along the pitch, after allowing for the angle. */
  metresPerPixelAlongPitch: number;
};

/**
 * Works out the angle and scale of the camera from the two lines the stumps give: the pitch (20.12 m) and the
 * crease (2.64 m). On the picture the pitch is shortened by cos of the angle and the crease lengthened by sin.
 */
export function estimateCamera(view: StumpsView | null | undefined): CameraEstimate | null {
  if (!view || !(view.pitchPx > 1) || !(view.creasePx >= 0)) return null;
  const along = view.pitchPx / PITCH_METRES; // pixels per metre along the pitch, times cos(yaw)
  const across = view.creasePx / CREASE_METRES; // pixels per metre across the pitch, times sin(yaw)
  const pxPerMetre = Math.hypot(along, across);
  if (!(pxPerMetre > 0)) return null;
  return {
    yawDegrees: (Math.atan2(across, along) * 180) / Math.PI,
    metresPerPixel: 1 / pxPerMetre,
    metresPerPixelAlongPitch: 1 / along,
  };
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * One scale for the whole skeleton: the pose model's trunk length against the trunk length the picture gives
 * once the stumps have set the scale. The model sizes the body by guesswork; the stumps do not.
 * Returns 1 when there is nothing to scale by, and never moves the size more than 15%.
 */
export function scaleFactor(frames: PoseFrame[], trunkPx: number[] | undefined, metresPerPixel: number | undefined): number {
  if (!trunkPx || !metresPerPixel) return 1;
  const model: number[] = [];
  const pixels: number[] = [];
  frames.forEach((f, i) => {
    if (!f || !f[11] || !trunkPx[i] || trunkPx[i] < 2) return;
    const hc = [(f[23][0] + f[24][0]) / 2, (f[23][1] + f[24][1]) / 2, (f[23][2] + f[24][2]) / 2];
    const sc = [(f[11][0] + f[12][0]) / 2, (f[11][1] + f[12][1]) / 2, (f[11][2] + f[12][2]) / 2];
    model.push(Math.hypot(sc[0] - hc[0], sc[1] - hc[1], sc[2] - hc[2]));
    pixels.push(trunkPx[i]);
  });
  if (model.length < 5) return 1;
  const s = (median(pixels) * metresPerPixel) / median(model);
  return Math.max(0.85, Math.min(1.15, s));
}

export function scaleFrames(frames: PoseFrame[], s: number): PoseFrame[] {
  if (Math.abs(s - 1) < 1e-6) return frames;
  return frames.map((f) => f.map((p) => [p[0] * s, p[1] * s, p[2] * s] as [number, number, number]));
}
