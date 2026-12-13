// Pure. Real cricket ground measurements (metres) and the maths that stands a clip's body points on the pitch.
// Nothing here touches three.js, so it can be tested.

export const GROUND = {
  pitchLength: 20.12,
  pitchWidth: 3.05,
  poppingCreaseFromStumps: 1.22,
  stumpHeight: 0.711,
  stumpSpan: 0.2286,
  /** Distance from the middle of the square to the rope. */
  boundaryRadius: 62,
  squareSize: 22,
  pavilion: { z: -78, width: 36, depth: 9, height: 8 },
  /** Real bowling creases sit at the stumps, return creases 1.32 m either side of the middle stump. */
  returnCreaseOffset: 1.32,
} as const;

export type P3 = [number, number, number];
export type V3 = { x: number; y: number; z: number };

/**
 * Body points from one frame (MediaPipe: x, y across the picture 0..1, y down, z about the same scale as x) as metres,
 * y up, with the feet on the ground and the hips over (0, ., 0). `heightM` is how tall the person is taken to be.
 */
export function figureFrame(frame: P3[], heightM = 1.75): V3[] {
  const feet = Math.max(frame[27][1], frame[28][1], frame[31][1], frame[32][1]);
  const top = Math.min(frame[0][1], frame[7][1], frame[8][1]);
  const span = Math.max(feet - top, 0.05);
  // The crown of the head is a little above the nose and ears.
  const k = (heightM * 0.93) / span;
  const hip = { x: (frame[23][0] + frame[24][0]) / 2, z: (frame[23][2] + frame[24][2]) / 2 };
  return frame.map(([x, y, z]) => ({ x: (x - hip.x) * k, y: (feet - y) * k, z: (z - hip.z) * k }));
}

/** Where the six stumps stand: [x, z] pairs, both ends. */
export function stumpPositions(): Array<[number, number]> {
  const half = GROUND.pitchLength / 2;
  const out: Array<[number, number]> = [];
  for (const end of [-half, half]) for (const dx of [-GROUND.stumpSpan / 2 + 0.0, 0, GROUND.stumpSpan / 2]) out.push([dx * 1, end]);
  return out;
}

/** The lines painted on the pitch: popping crease and return creases at each end, as [x1, z1, x2, z2]. */
export function creaseLines(): Array<[number, number, number, number]> {
  const half = GROUND.pitchLength / 2;
  const lines: Array<[number, number, number, number]> = [];
  for (const sign of [-1, 1]) {
    const bowling = sign * half;
    const popping = sign * (half - GROUND.poppingCreaseFromStumps);
    lines.push([-GROUND.pitchWidth / 2, bowling, GROUND.pitchWidth / 2, bowling]);
    lines.push([-GROUND.pitchWidth / 2 - 0.3, popping, GROUND.pitchWidth / 2 + 0.3, popping]);
    for (const dx of [-GROUND.returnCreaseOffset, GROUND.returnCreaseOffset]) lines.push([dx, bowling, dx, bowling - sign * 1.2]);
  }
  return lines;
}

/** Pairs of body points joined by a line: torso, arms and legs (MediaPipe's 33 points). */
export const BONES: Array<[number, number]> = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32], [15, 19], [16, 20],
];
export const HEAD_POINT = 0;
