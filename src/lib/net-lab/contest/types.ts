// Net Lab contest: the shapes shared by the outcome engine, the field setter, the screens and the database rows.
// Ground frame: see constants.ts (x off side positive, y towards the bowler, z up, metres).

import type { Flight } from './physics';

export const OUTCOMES = ['no-ball', 'wide', 'dot', '1', '2', '3', '4', '6', 'bowled', 'caught', 'lbw'] as const;
export type Outcome = (typeof OUTCOMES)[number];

export type FielderRole = 'fielder' | 'keeper' | 'bowler';
export type Fielder = { id: string; role: FielderRole; x: number; y: number; label?: string };
export type Field = { name: string; fielders: Fielder[] };

/** What the tracker read from the delivery (the ball story). Anything it could not read is null, never a guess. */
export type Delivery = {
  paceMs: number | null;
  /** Where it pitched */
  bounce: { x: number; y: number } | null;
  /** Where it was as it reached the batter: across the stump line and how high */
  atBatter: { x: number; z: number } | null;
  /** Where the tracked path crosses the stump plane if nothing is in the way */
  projected: { x: number; z: number } | null;
  /** 0 to 1: how well the path fits the detections */
  confidence: number;
};

/** Where the bowler's front foot landed, from pose. */
export type FrontFoot = {
  /** The back-most part of the grounded foot along the pitch (m, ground frame). Legal when it is on or behind the popping crease. */
  rearEdgeY: number;
  confidence: number;
  /** Which frame shows the landing, for the evidence image */
  frame?: number;
} | null;

export type Contact = 'none' | 'bat' | 'edge' | 'pad';
export type ShotExit = { speed: number; dirDeg: number; launchDeg: number; confidence: number; contactHeight?: number };

export type Shot = {
  /** The batter played at it */
  offered: boolean;
  contact: Contact;
  /** Needed for bat and edge */
  exit?: ShotExit | null;
  /** Needed for pad: where the ball struck the pad */
  impact?: { x: number; z: number; confidence: number } | null;
} | null;

/** The batter's front leg from pose, in the ground frame: ankle and knee keypoints projected straight down onto the pitch through the calibration. */
export type BatterPose = {
  frontAnkle: { x: number; y: number } | null;
  frontKnee: { x: number; y: number } | null;
  confidence: number;
} | null;

export type BallInput = {
  delivery: Delivery | null;
  foot: FrontFoot;
  shot: Shot;
  /** Stump or bail movement seen after the ball: true, false, or null when not visible */
  stumpsDisturbed?: boolean | null;
  /** Where the batter's front pad was, for the LBW impact distance. Null or missing: the popping crease is used and the confidence is lowered. */
  batter?: BatterPose;
};

export type Format = {
  wideOffM: number; wideLegM: number; boundaryRadius: number; innerRing: number;
  onFieldCall: 'out' | 'not-out';
  noBallPenalty: number; widePenalty: number;
  /** The batter's hand, copied from their profile when the session started; the replays are drawn for it (a left-hander is the right-hander mirrored) */
  batterHand?: 'RHB' | 'LHB';
};

export type ReviewVerdict = 'out' | 'not-out' | 'umpires-call';
export type LbwReview = {
  pitching: { zone: 'in-line' | 'outside-off' | 'outside-leg'; verdict: ReviewVerdict; x: number };
  impact: { zone: 'in-line' | 'outside-off' | 'outside-leg'; verdict: ReviewVerdict; x: number; shotOffered: boolean };
  wicket: { verdict: ReviewVerdict; x: number; z: number };
  final: 'out' | 'not-out';
  umpiresCall: boolean;
};

export type BallCall = {
  /** null when something the call needs was not read; `missing` says what */
  outcome: Outcome | null;
  missing: string[];
  /** One line */
  reason: string;
  /** 0 to 1 */
  confidence: number;
  /** Below the confidence bar: show it and let the players accept or replay */
  needsConfirmation: boolean;
  extras: { noBall: boolean; wide: boolean };
  runsOffBat: number;
  /** Everything the batting side gets for the ball: extras plus runs */
  totalRuns: number;
  wicket: 'bowled' | 'caught' | 'lbw' | null;
  review: LbwReview | null;
  /** The shot flown over the ground, for the replay */
  flight: Flight | null;
  /** Where the ball ended: caught or picked up by this fielder, or crossed the rope */
  endedAt: { kind: 'caught' | 'fielded' | 'boundary' | 'stopped'; x: number; y: number; t: number; fielderId?: string } | null;
  evidence: {
    footMarginM: number | null; landingFrame: number | null; bounce: { x: number; y: number } | null;
    /** What the tracker read of the delivery, for the result card (pace, line, length) and the DRS view. Never stored. */
    track?: { paceMs: number | null; atBatter: { x: number; z: number } | null; projected: { x: number; z: number } | null };
    /** What the batter's bat or pad did to the ball, as read: none (left or missed), bat, edge or pad. For the replay of a played shot or a leave. */
    contact?: 'none' | 'bat' | 'edge' | 'pad';
    /** LBW only: where the ball met the pad. Distance is from the batter's stumps, height is measured, source says whether pose placed the pad. */
    impact?: { distanceM: number; heightM: number; source: 'pose' | 'crease' };
  };
};
