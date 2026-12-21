/**
 * How accurate each SHIFTUP measure has to be before a single number is shown for it.
 *
 * A target is the largest predicted error (the calibrated 90% half-width, not the typical error) at which the
 * app shows one value. Past it the app shows a range and the reason, and past three times it the app shows nothing.
 * Angles are in degrees, lengths in centimetres, speeds and strides as a percentage of the value.
 */

/** ° degrees, cm centimetres, % percent of the value (or, for the shot class, percent wrong), pp percentage points, frames video frames. */
export type Unit = '°' | 'cm' | '%' | 'pp' | 'frames';

export const ACCURACY_IDS = [
  'frontKneeAtFootContact',
  'frontKneeAtRelease',
  'trunkSideBendAtRelease',
  'hipShoulderSeparation',
  'counterRotation',
  'releaseHeight',
  'runUpArmWidth',
  'strideLength',
  'approachSpeed',
  'releaseSpeed',
  'line',
  'length',
  // Batting.
  'headDrift',
  'headOverFrontKnee',
  'batFrontKnee',
  'batBackKnee',
  'battingStride',
  'hipOpenness',
  'shoulderOpenness',
  'backliftHeight',
  'backliftDirection',
  'batPathAngle',
  'attackAngle',
  'batFaceTilt',
  'batSpeed',
  'triggerTiming',
  'weightTransfer',
  'shotClass',
] as const;
export type AccuracyId = (typeof ACCURACY_IDS)[number];

export type AccuracyTarget = {
  label: string;
  unit: Unit;
  /** Largest allowed predicted error, in `unit`. Null where no target has been set. */
  target: number | null;
  /** Which camera position measures it best. */
  view: 'side-on' | 'behind' | 'either';
  /** False for measures SHIFTUP does not compute from a phone clip yet. They are never shown. */
  measured: boolean;
  /** Plain-English name for the target class. */
  group: string;
  /** Which sport the measure belongs to. */
  sport: 'bowling' | 'batting';
  /** Lowest frame rate the recording guide asks for. Defaults to 60. */
  minFps?: number;
  /** Highest frame rate the target is set for, where more frames stop helping (a target counted in frames). */
  maxFps?: number;
  /**
   * A measure that does not yet meet its target on the recommended conditions. CI holds its mean error to this ceiling
   * (in the target's unit) instead of 60% of the target, so it cannot get worse, and it is published as a miss.
   */
  knownMiss?: { ceiling: number; why: string };
  /**
   * A measure whose target is met only when the ball is tracked through the hit, because the ball's path is the one thing
   * that times the contact below a frame. The recommended conditions include the ball in view. Without it the measure
   * is shown as a range, and CI holds its mean error without the ball to this ceiling so it cannot get worse.
   */
  needsBall?: { ceiling: number; why: string };
};

export const ACCURACY_TARGETS: Record<AccuracyId, AccuracyTarget> = {
  frontKneeAtFootContact: { label: 'Front knee at front-foot contact', unit: '°', target: 4, view: 'side-on', measured: true, group: 'Big joint angle', sport: 'bowling', minFps: 120 },
  frontKneeAtRelease: { label: 'Front knee at release', unit: '°', target: 4, view: 'side-on', measured: true, group: 'Big joint angle', sport: 'bowling' },
  // A trunk-to-pelvis lean is read like a big joint angle. The brief did not name it, so it takes the big-joint target.
  trunkSideBendAtRelease: { label: 'Trunk side-bend at release', unit: '°', target: 4, view: 'behind', measured: true, group: 'Big joint angle', sport: 'bowling' },
  hipShoulderSeparation: { label: 'Hip-shoulder separation', unit: '°', target: 7, view: 'behind', measured: true, group: 'Separation and rotation', sport: 'bowling' },
  counterRotation: { label: 'Shoulder counter-rotation', unit: '°', target: 7, view: 'behind', measured: true, group: 'Separation and rotation', sport: 'bowling' },
  releaseHeight: { label: 'Release height', unit: 'cm', target: 4, view: 'side-on', measured: true, group: 'Length', sport: 'bowling' },
  // Wrist distance from the body line. The brief did not name it; it takes the release-height length target.
  runUpArmWidth: { label: 'Arm width in the run-up', unit: 'cm', target: 4, view: 'behind', measured: true, group: 'Length', sport: 'bowling' },
  strideLength: { label: 'Stride length', unit: '%', target: 5, view: 'side-on', measured: true, group: 'Stride', sport: 'bowling' },
  approachSpeed: { label: 'Run-up speed', unit: '%', target: 5, view: 'side-on', measured: true, group: 'Speed', sport: 'bowling' },
  releaseSpeed: { label: 'Release speed', unit: '%', target: 5, view: 'side-on', measured: true, group: 'Speed', sport: 'bowling' },
  // Line and length need the ball tracked in 3D. Nothing computes them yet, so there is no target to hold them to.
  line: { label: 'Line', unit: 'cm', target: null, view: 'behind', measured: false, group: 'Ball', sport: 'bowling' },
  length: { label: 'Length', unit: 'cm', target: null, view: 'side-on', measured: false, group: 'Ball', sport: 'bowling' },

  // Batting. The head measures are in centimetres on the ground plane, relative to the front foot, so they need no world position.
  headDrift: { label: 'Head movement after the front foot lands', unit: 'cm', target: 3, view: 'side-on', measured: true, group: 'Head', sport: 'batting', minFps: 120 },
  // The brief gave no number for head-over-knee alignment. It takes the length target.
  headOverFrontKnee: { label: 'Head over front knee at contact', unit: 'cm', target: 4, view: 'side-on', measured: true, group: 'Head', sport: 'batting', minFps: 120 },
  batFrontKnee: { label: 'Front knee at contact', unit: '°', target: 4, view: 'side-on', measured: true, group: 'Big joint angle', sport: 'batting', minFps: 120 },
  batBackKnee: { label: 'Back knee at contact', unit: '°', target: 4, view: 'side-on', measured: true, group: 'Big joint angle', sport: 'batting', minFps: 120 },
  battingStride: { label: 'Stride length', unit: '%', target: 5, view: 'side-on', measured: true, group: 'Stride', sport: 'batting' },
  hipOpenness: { label: 'Hip alignment at contact', unit: '°', target: 7, view: 'behind', measured: true, group: 'Alignment', sport: 'batting', minFps: 120 },
  shoulderOpenness: { label: 'Shoulder alignment at contact', unit: '°', target: 7, view: 'behind', measured: true, group: 'Alignment', sport: 'batting', minFps: 120 },
  backliftHeight: { label: 'Backlift height', unit: '°', target: 5, view: 'side-on', measured: true, group: 'Backlift', sport: 'batting' },
  backliftDirection: { label: 'Backlift direction', unit: '°', target: 5, view: 'behind', measured: true, group: 'Backlift', sport: 'batting' },
  batPathAngle: { label: 'Bat path at contact', unit: '°', target: 7, view: 'behind', measured: true, group: 'Bat', sport: 'batting', minFps: 120 },
  attackAngle: { label: 'Downswing angle at contact', unit: '°', target: 7, view: 'side-on', measured: true, group: 'Bat', sport: 'batting', minFps: 240, needsBall: { ceiling: 16, why: 'Without the ball, the contact is timed only from the bat itself, to about a frame. At 240 fps the bat turns about 7° a frame, and the angle changes with it.' } },
  batFaceTilt: { label: 'Bat face tilt at contact', unit: '°', target: 7, view: 'behind', measured: true, group: 'Bat', sport: 'batting', minFps: 240 },
  batSpeed: { label: 'Bat speed at contact', unit: '%', target: 8, view: 'side-on', measured: true, group: 'Bat', sport: 'batting', minFps: 120, needsBall: { ceiling: 12, why: 'The bat is speeding up as it reaches the ball and slows at once on contact, so a frame of timing error is several percent of speed. Only the ball times it closer.' } },
  triggerTiming: { label: 'Trigger against bowler release', unit: 'frames', target: 1, view: 'side-on', measured: true, group: 'Timing', sport: 'batting', maxFps: 120 },
  weightTransfer: { label: 'Weight transfer', unit: 'pp', target: 5, view: 'side-on', measured: true, group: 'Balance', sport: 'batting' },
  shotClass: { label: 'Shot type', unit: '%', target: 10, view: 'either', measured: true, group: 'Shot', sport: 'batting', minFps: 120 },
};

/** Past this many targets of predicted error, nothing is shown at all. */
export const WITHHOLD_MULTIPLE = 3;
/** The stated range must cover the truth at least this often on the validation set. */
export const COVERAGE_GOAL = 0.9;
/** CI fails when the mean error on the reference conditions passes this share of a target. */
export const CI_SHARE_OF_TARGET = 0.6;
