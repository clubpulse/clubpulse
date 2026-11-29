/**
 * Pitch-aware LBW advice. Coordinates, in metres, in the picture of the pitch (not the camera):
 *   x  across the pitch, 0 at the middle stump (the sign of the leg side is given separately);
 *   y  up from the ground;
 *   z  along the pitch from the bowler's stumps (0) to the batter's stumps (PITCH_LENGTH).
 * Everything here is ADVISORY ONLY. It is not a decision aid for a match official.
 */
export type Vec3 = [number, number, number];

export type BallTrack = {
  /** Frame times, seconds. */
  t: number[];
  /** The ball's centre per frame, or null where the tracker lost it. */
  points: (Vec3 | null)[];
  /** One-sigma noise of a tracked point, metres. Across the pitch, up, and along it (depth is the worst for one camera). */
  sigma?: { lat: number; h: number; depth: number };
};

export type Surface = 'turf' | 'matting' | 'artificial';
export type GrassCover = 'none' | 'light' | 'full';
export type Moisture = 'dry' | 'normal' | 'damp';
export type Wear = 'new' | 'used' | 'worn';
export type BowlerClass = 'pace' | 'spin';

export type PitchMeta = {
  surface: Surface;
  grassCover?: GrassCover;
  moisture?: Moisture;
  wear?: Wear;
  groundId?: string | null;
};

/** What the ball did at the bounce, per delivery. */
export type Behaviour = {
  /** Vertical speed after the bounce over before it (the bounce, or rebound ratio). */
  rebound: number;
  /** Share of the along-the-pitch speed lost at the bounce (0.2 is 20%). */
  paceLoss: number;
  /** Sideways kick at the bounce as a share of the pre-bounce speed along the pitch (a tangent of an angle). */
  lateralKick: number;
  /** The sideways deviation at the bounce, degrees: seam movement from a pace bowler, turn from a spinner. */
  deviationDeg: number;
  kind: 'seam' | 'turn';
  bowlerClass: BowlerClass;
};

export type Gauss = { m: number; v: number };
/** The prior for one delivery's behaviour: mean and variance of each of the three numbers. */
export type Prior = { e: Gauss; rz: Gauss; k: Gauss };

export type RefusalCode =
  | 'dropout'
  | 'too-few-frames-before'
  | 'too-few-frames-after'
  | 'bounce-to-pad-too-short'
  | 'no-bounce'
  | 'implausible-track';

export type Verdict = 'hitting' | 'missing' | 'inconclusive';

export const ADVISORY = 'Advisory only';

export type PriorSource = 'none' | 'global' | 'pitch-type' | 'match';

export type Prediction = {
  ok: true;
  advisory: typeof ADVISORY;
  verdict: Verdict;
  /** Chance the ball would have hit the stumps, 0 to 1. */
  probability: number;
  /** Where the ball would have crossed the line of the stumps (centre, metres) and a 90% range around it. */
  predicted: { x: number; y: number };
  range: { x: [number, number]; y: [number, number] };
  sigma: { x: number; y: number };
  bounce: { x: number; z: number; t: number; toPad: number; padToStumps: number };
  behaviour: Behaviour;
  /** What this delivery's own data says about the bounce, before any prior: the value a match profile learns from. */
  observation: { bowlerClass: BowlerClass; e: Gauss; rz: Gauss; k: Gauss; postFrames: number; toPad: number };
  /** The post-bounce frames the delivery's own data had. */
  postFrames: number;
  priorSource: PriorSource;
  /** Bounced outside leg stump (so not out whatever the path), or null when the leg side is not known. */
  pitchedOutsideLeg: boolean | null;
  summary: string;
};

export type Refusal = {
  ok: false;
  advisory: typeof ADVISORY;
  reason: RefusalCode;
  message: string;
};

export type LbwResult = Prediction | Refusal;
