/**
 * How accurate each SHIFTUP measure has to be before a single number is shown for it.
 *
 * A target is the largest predicted error (the calibrated 90% half-width, not the typical error) at which the
 * app shows one value. Past it the app shows a range and the reason, and past three times it the app shows nothing.
 * Angles are in degrees, lengths in centimetres, speeds and strides as a percentage of the value.
 */

export type Unit = '°' | 'cm' | '%';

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
};

/** Past this many targets of predicted error, nothing is shown at all. */
export const WITHHOLD_MULTIPLE = 3;
/** The stated range must cover the truth at least this often on the validation set. */
export const COVERAGE_GOAL = 0.9;
/** CI fails when the mean error on the reference conditions passes this share of a target. */
export const CI_SHARE_OF_TARGET = 0.6;
