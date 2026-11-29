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
  /** Batting only: whether the bowler is in the picture, which trigger timing needs. */
  bowlerInFrame?: boolean;
  /** Batting only: whether the ball is being tracked through the hit. The downswing angle is held to its target only when it is. */
  ballTracked?: boolean;
};

export type PrecheckWarning = {
  code: 'low-fps' | 'low-fps-fine' | 'low-fps-finest' | 'no-stumps' | 'no-bowler' | 'no-ball' | 'wrong-view' | 'low-coverage';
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
const NEEDS_STUMPS = (id: AccuracyId) =>
  ACCURACY_TARGETS[id].sport === 'bowling'
    ? ACCURACY_TARGETS[id].unit !== '°' && id !== 'releaseSpeed'
    // Batting: lengths and speeds need the scale; angles to the pitch need the camera angle the stumps give.
    : ACCURACY_TARGETS[id].unit === 'cm' || ['battingStride', 'batSpeed', 'hipOpenness', 'shoulderOpenness', 'backliftDirection', 'batPathAngle', 'batFaceTilt', 'shotClass'].includes(id);

/**
 * Checks how a clip was filmed before the analysis runs, and says what to change. It never blocks the analysis:
 * the gate still decides what is shown. It saves the person finding out from a wall of ranges.
 */
export function precheck(input: PrecheckInput): PrecheckResult {
  const sport = input.sport ?? 'bowling';
  const ids = ACCURACY_IDS.filter((id) => ACCURACY_TARGETS[id].sport === sport && ACCURACY_TARGETS[id].measured);
  const warnings: PrecheckWarning[] = [];

  const low60 = ids.filter((id) => input.fps < 55 && (ACCURACY_TARGETS[id].minFps ?? 60) < 110);
  if (low60.length) {
    warnings.push({ code: 'low-fps', message: 'Film at 60 frames per second or more. At this frame rate the foot contacts and release fall between frames.', metrics: low60 });
  }
  const fine = ids.filter((id) => (ACCURACY_TARGETS[id].minFps ?? 60) >= 120 && (ACCURACY_TARGETS[id].minFps ?? 60) < 240 && input.fps < 110);
  if (fine.length) {
    warnings.push({ code: 'low-fps-fine', message: 'These measures need 120 frames per second or more: the moment of foot contact or bat contact moves too fast for less.', metrics: fine });
  }

  const finest = ids.filter((id) => (ACCURACY_TARGETS[id].minFps ?? 60) >= 240 && input.fps < 220);
  if (finest.length) {
    warnings.push({ code: 'low-fps-finest', message: 'These need 240 frames per second (slow-motion mode): the bat turns about 14 degrees between frames at 120, so the angle at contact cannot be pinned down.', metrics: finest });
  }
  if (sport === 'batting' && input.bowlerInFrame === false) {
    warnings.push({ code: 'no-bowler', message: 'Keep the bowler in the picture as well as the batter. Trigger timing is measured against the moment the ball is released.', metrics: ids.filter((id) => id === 'triggerTiming') });
  }

  if (sport === 'batting' && input.ballTracked === false) {
    const m = ids.filter((id) => !!ACCURACY_TARGETS[id].needsBall);
    if (m.length) warnings.push({ code: 'no-ball', message: 'Film in bright light with the ball in view through the hit. The ball is what times the moment of contact to a fraction of a frame; from the bat alone the downswing angle is only a range.', metrics: m });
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
  headDrift: 'How far the head moves over the front foot shows from the side. Contact is fast, so it needs 120 frames per second.',
  headOverFrontKnee: 'Head over the knee shows from the side, with the stumps setting the scale.',
  batFrontKnee: 'The knee bends in the plane you see from the side.',
  batBackKnee: 'The knee bends in the plane you see from the side.',
  battingStride: 'The gap between the feet shows from the side, with the stumps setting the scale.',
  hipOpenness: 'How far the hips have turned towards the bowler shows from behind, with the stumps giving the camera angle.',
  shoulderOpenness: 'How far the shoulders have turned towards the bowler shows from behind, with the stumps giving the camera angle.',
  backliftHeight: 'How high the bat is lifted shows from the side. Keep the whole bat in frame and clear of the body.',
  backliftDirection: 'Which way the bat points at the top of the backlift shows from behind, with the stumps giving the camera angle.',
  batPathAngle: 'The line the bat swings along shows from behind, with the stumps giving the camera angle. Use 120 frames per second or more.',
  attackAngle: 'How steeply the bat comes down or up at contact shows from the side. It needs 240 frames per second (slow motion) and the ball in view through the hit, which is what times the contact.',
  batFaceTilt: 'Which way the face of the blade points shows from behind, where both edges of the blade can be seen. From the side the blade is edge-on and it is not shown. It needs 240 frames per second (slow motion).',
  batSpeed: 'Bat speed needs 120 frames per second or more and the stumps for scale. A blurred or hidden bat is not measured.',
  triggerTiming: 'Needs the bowler and the batter in the same picture, at 60 to 120 frames per second.',
  weightTransfer: 'Where the weight sits between the feet shows from the side.',
  shotClass: 'The shot type comes from the bat path and speed, so it needs the same camera as those: from behind with the stumps, at 120 frames per second or more.',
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
