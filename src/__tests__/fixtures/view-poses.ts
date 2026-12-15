// Landmark fixtures for the camera-view detector, laid out like MediaPipe Pose output (normalised x, y, visibility).
// 200 x 400 frame, trunk 100 px (shoulders at y 80, hips at y 180), leg 160 px. They are built from real-like proportions,
// not recorded from a clip: no clip, frame or landmark data from a real clip is kept in the repo.

import { L, type Landmark } from '@/lib/analysis/pose-metrics';

export const W = 200;
export const H = 400;

type Opts = {
  /** Which way the face looks: 'camera' (front-on camera), 'profile' (side-on camera, facing right) */
  face: 'camera' | 'profile';
  shoulderWidth: number;
  /** Horizontal gap between the ankles in px */
  feet: number;
  /** Wrist offset in px, to make the swing */
  swing?: number;
};

const IDX = { lEye: 2, rEye: 5, lEar: 7, rEar: 8 };

export function pose(o: Opts): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.95 }));
  const put = (i: number, x: number, y: number, v = 0.95) => { lm[i] = { x: x / W, y: y / H, visibility: v }; };
  if (o.face === 'camera') {
    put(L.nose, 100, 42); put(IDX.lEye, 94, 36); put(IDX.rEye, 106, 36); put(IDX.lEar, 87, 40); put(IDX.rEar, 113, 40);
  } else {
    put(L.nose, 118, 42); put(IDX.rEye, 108, 36); put(IDX.lEye, 104, 36, 0.2); put(IDX.rEar, 98, 40); put(IDX.lEar, 96, 40, 0.15);
  }
  put(L.lShoulder, 100 - o.shoulderWidth / 2, 80); put(L.rShoulder, 100 + o.shoulderWidth / 2, 80);
  put(L.lElbow, 90, 120); put(L.rElbow, 110, 120);
  const s = o.swing ?? 0;
  put(L.lWrist, 88 + s, 160); put(L.rWrist, 112 + s, 160);
  put(L.lHip, 92, 180); put(L.rHip, 108, 180); put(L.lKnee, 92, 250); put(L.rKnee, 108, 250);
  put(L.lAnkle, 100 - o.feet / 2, 340); put(L.rAnkle, 100 + o.feet / 2, 340);
  return lm;
}

const repeat = (n: number, f: (i: number) => Landmark[]) => Array.from({ length: n }, (_, i) => f(i));

/** Front-on camera, batter in stance: face to camera, shoulders narrow (about 0.5 of the trunk, as measured on a real front-on clip), feet one behind the other. */
export const frontOnStance = () => repeat(20, () => pose({ face: 'camera', shoulderWidth: 50, feet: 8 }));

/** Side-on camera, batter in stance: profile, chest open, feet spread across the frame. */
export const sideOnStance = () => repeat(20, () => pose({ face: 'profile', shoulderWidth: 90, feet: 80 }));

/** Open-chest side-on: shoulders at full width, profile, wide feet. */
export const openChestSideOn = () => repeat(20, () => pose({ face: 'profile', shoulderWidth: 100, feet: 80 }));

/** Front-on drive: stance, then a fast swing, then contact with the shoulders closed (about 0.2 of the trunk). */
export const closedShoulderFrontOnDrive = () => [
  ...repeat(8, () => pose({ face: 'camera', shoulderWidth: 50, feet: 8 })),
  ...repeat(6, (i) => pose({ face: 'camera', shoulderWidth: 30, feet: 20, swing: 30 * (i + 1) })),
  ...repeat(4, () => pose({ face: 'camera', shoulderWidth: 20, feet: 30, swing: 190 })),
];

/** Just the contact frames of that drive: the detector must never be confident side-on here. */
export const closedShoulderContactOnly = () => repeat(12, () => pose({ face: 'camera', shoulderWidth: 20, feet: 30, swing: 190 }));

/** Diagonal camera: a three-quarter face, half-open feet. Not decisive either way. */
export const diagonal = () => repeat(20, () => {
  const lm = pose({ face: 'camera', shoulderWidth: 70, feet: 45 });
  lm[L.nose] = { ...lm[L.nose], x: lm[L.nose].x + 0.07 };
  return lm;
});
