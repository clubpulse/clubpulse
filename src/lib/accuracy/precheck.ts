import { estimateCamera, type StumpsView } from './camera';
import { ACCURACY_IDS, ACCURACY_TARGETS, type AccuracyId } from './targets';

export type PrecheckInput = {
  /** Frame rate the clip was recorded at. */
  fps: number;
  /** What the picture shows of the stumps. Null or missing when they are not in frame. */
  stumps?: StumpsView | null;
  /** Share of the action the pose model saw, 0 to 1, if known before analysis. */
  coverage?: number | null;
  sport?: 'bowling' | 'batting';
};

export type PrecheckWarning = {
  code: 'low-fps' | 'low-fps-fine' | 'no-stumps' | 'wrong-view' | 'low-coverage';
  /** One plain sentence telling the person what to change. */
  message: string;
  /** The metrics that will be a range or left out because of it. */
  metrics: AccuracyId[];
};

export type PrecheckResult = { ok: boolean; warnings: PrecheckWarning[]; viewDegrees: number | null };

/** The angle at which a camera counts as side-on (square to the pitch) and as behind (looking down it). */
export const SIDE_ON_MAX_DEGREES = 25;
export const BEHIND_MIN_DEGREES = 55;

/** Metrics that need the scale the stumps give. */
const NEEDS_STUMPS = (id: AccuracyId) => ACCURACY_TARGETS[id].unit !== '°' && id !== 'releaseSpeed';

/**
 * Checks how a clip was filmed before the analysis runs, and says what to change. It never blocks the analysis:
 * the gate still decides what is shown. It saves the person finding out from a wall of ranges.
 */
export function precheck(input: PrecheckInput): PrecheckResult {
  const sport = input.sport ?? 'bowling';
  const ids = ACCURACY_IDS.filter((id) => ACCURACY_TARGETS[id].sport === sport && ACCURACY_TARGETS[id].measured);
  const warnings: PrecheckWarning[] = [];

  const low60 = ids.filter((id) => input.fps < 55 && ACCURACY_TARGETS[id].minFps !== 120);
  if (low60.length) {
    warnings.push({ code: 'low-fps', message: 'Film at 60 frames per second or more. At this frame rate the foot contacts and release fall between frames.', metrics: low60 });
  }
  const fine = ids.filter((id) => (ACCURACY_TARGETS[id].minFps ?? 60) >= 120 && input.fps < 110);
  if (fine.length) {
    warnings.push({ code: 'low-fps-fine', message: 'These measures need 120 frames per second or more: the moment of foot contact or bat contact moves too fast for less.', metrics: fine });
  }

  const camera = estimateCamera(input.stumps);
  if (!camera) {
    const m = ids.filter(NEEDS_STUMPS);
    warnings.push({ code: 'no-stumps', message: 'Keep both sets of stumps in frame. They set the scale and the camera angle for lengths and speeds.', metrics: m });
  } else {
    const wrong = ids.filter((id) => {
      const v = ACCURACY_TARGETS[id].view;
      return (v === 'side-on' && camera.yawDegrees > SIDE_ON_MAX_DEGREES) || (v === 'behind' && camera.yawDegrees < BEHIND_MIN_DEGREES);
    });
    if (wrong.length) {
      const needSide = wrong.some((id) => ACCURACY_TARGETS[id].view === 'side-on');
      warnings.push({
        code: 'wrong-view',
        message: needSide
          ? 'Move the camera square on to the pitch (side-on, level with square leg or point) for these. Another clip from behind covers the others.'
          : 'Film from behind, looking down the pitch, for these. Another side-on clip covers the others.',
        metrics: wrong,
      });
    }
  }

  if (typeof input.coverage === 'number' && input.coverage < 0.7) {
    warnings.push({ code: 'low-coverage', message: 'The camera is not seeing the whole body. Step back until the bowler or batter is fully in frame from the run-up to the finish.', metrics: ids });
  }
  return { ok: warnings.length === 0, warnings, viewDegrees: camera ? camera.yawDegrees : null };
}

/** Why each measure wants the camera where it does, in words a player can follow. */
export const CAMERA_WHY: Partial<Record<AccuracyId, string>> = {
  frontKneeAtFootContact: 'The knee bends in the plane you see from the side. Contact is fast, so it needs 120 frames per second.',
  frontKneeAtRelease: 'The knee bends in the plane you see from the side.',
  trunkSideBendAtRelease: 'Leaning to the side shows from behind or in front, not from the side.',
  hipShoulderSeparation: 'The twist between hips and shoulders shows from behind.',
  counterRotation: 'How far the shoulders wind back shows from behind.',
  releaseHeight: 'Height is read from the side, with the stumps setting the scale.',
  runUpArmWidth: 'How wide the arms swing shows from behind.',
  strideLength: 'The gap between the feet shows from the side, with the stumps setting the scale.',
  approachSpeed: 'Run-up speed needs a steady side-on camera and the stumps for scale.',
  releaseSpeed: 'Speed comes from tracking the ball; see the ball-speed guide.',
};

/** The standing advice, per metric, for the recording guide screen. */
export function recordingGuide(sport: 'bowling' | 'batting'): { id: AccuracyId; label: string; view: string; minFps: number; why: string }[] {
  return ACCURACY_IDS.filter((id) => ACCURACY_TARGETS[id].sport === sport && ACCURACY_TARGETS[id].measured).map((id) => {
    const t = ACCURACY_TARGETS[id];
    return {
      id, label: t.label,
      view: t.view === 'side-on' ? 'Side-on (level with square leg or point)' : t.view === 'behind' ? 'From behind, looking down the pitch' : 'Either',
      minFps: t.minFps ?? 60,
      why: CAMERA_WHY[id] ?? '',
    };
  });
}
