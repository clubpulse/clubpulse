// Technique scoring from body landmarks (33-point layout). Pure functions, no browser needed.
//
// Batting is measured in a short window around contact. Bowling is measured at release, after the
// front foot lands. Averaging a whole clip, including the run-up or the walk back, says nothing
// about the action itself.
//
// The ideal ranges are coaching rules of thumb, not validated biomechanics. Treat scores as a guide.

import type { BatRead } from '@/lib/analysis/bat-line';
import { consistentArmAngle } from '@/lib/analysis/arm-check';
import { repairBoneLengths, type BoneLengths } from '@/lib/analysis/bone-length';
import { CLEAR_IMAGE, clearReasonFrom, judgeMetric, type ClearReason } from '@/lib/analysis/metric-confidence';

/** One body point: x and y as a share of the frame (0 to 1), and how sure the model is it can see it */
export type Landmark = { x: number; y: number; z?: number; visibility?: number };

export const MIN_FRAMES = 10;
export const MIN_VISIBILITY = 0.5;

// Landmark indices of the 33-point layout ("left" is the player's own left)
export const L = { nose: 0, lShoulder: 11, rShoulder: 12, lElbow: 13, rElbow: 14, lWrist: 15, rWrist: 16,
  lHip: 23, rHip: 24, lKnee: 25, rKnee: 26, lAnkle: 27, rAnkle: 28 };

/** Face landmarks (33-point layout). Kept apart from L, which is the set of body joints. */
const FACE = { lEye: 2, rEye: 5, lEar: 7, rEar: 8 } as const;

export type Mode = 'bowling' | 'batting';
export type Hand = 'right' | 'left';
export type Point = { x: number; y: number };

// Shot types — each has different biomechanical targets
export type ShotType = 'drive' | 'pull' | 'cut' | 'sweep' | 'defence' | 'leave';

export const SHOT_TYPE_LABELS: Record<ShotType, string> = {
  drive:   'Drive',
  pull:    'Pull / Hook',
  cut:     'Cut',
  sweep:   'Sweep',
  defence: 'Defence',
  leave:   'Leave',
};

export type MetricDef = {
  key: string; label: string; unit: string;
  /** The acceptable range. Inside it scores 85 or more. */
  ideal: [number, number];
  /** The value that scores 100. Defaults to the middle of the range, or to 0 for a range starting at 0. */
  best?: number;
  /** How far outside the range the score reaches 0 */
  tolerance: number;
  tip: string;
};
export type ScoreConfidence = 'high' | 'medium' | 'low';

/** Shown instead of a number when the picture is too unclear to trust a score. */
export const LOW_CONFIDENCE_MESSAGE = 'try again: film side-on with your whole body in frame';

/** Shown with the score when the clip was shot below about 20 frames a second. */
export const LOW_FPS_MESSAGE = 'film at normal speed for a better reading';

export type MetricResult = MetricDef & {
  value: number; score: number;
  /** Shown, but left out of the overall score, because it is part of a unique action */
  excused?: boolean;
  /** How much to trust this number, from the tracking and the event detection. */
  confidence?: ScoreConfidence;
  /** Why a low reading was dropped, so the retake line can name it. */
  clearReason?: ClearReason;
  /** The bat line found in the picture (far clips), full-frame normalised: where the angle was read from */
  bat?: { handle: { x: number; y: number }; toe: { x: number; y: number } };
  /** Phase or window this reading was taken from, for the result and the report caption. */
  readFrom?: string;
  /** Frame index of the worst moment, when the measure reports one. */
  worstFrame?: number;
  /** Seconds of the worst moment, when the measure reports one. */
  worstTime?: number;
};

/** Index of the two extra points a far clip's bat line is drawn with, after the 33 pose landmarks */
export const BAT_HANDLE = 33;
export const BAT_TOE = 34;

/** The pose with the bat line's two ends appended (handle, toe), when the bat was read from the picture */
export function withBatLandmarks<T extends { x: number; y: number; visibility?: number }>(pose: T[], metrics: MetricResult[]): T[] {
  const bat = metrics.find((m) => m.key === 'batSwingPlane' && !m.excused && m.bat)?.bat;
  if (!bat) return pose;
  const out = pose.slice(0, BAT_HANDLE);
  while (out.length < BAT_HANDLE) out.push({ x: 0, y: 0, visibility: 0 } as T);
  out.push({ x: bat.handle.x, y: bat.handle.y, visibility: 1 } as T, { x: bat.toe.x, y: bat.toe.y, visibility: 1 } as T);
  return out;
}

/** Where the camera is: square of the wicket (side-on), or looking straight down the pitch (front-on) */
export type View = 'side' | 'front';

/** A measure at or above this is on target: it is inside its range */
export const ON_TARGET = 85;

// Shot-type-aware ideal ranges for batting metrics.
// Each entry overrides the default ideal for that shot.
// Keys match the metric keys in METRICS.batting.
const SHOT_OVERRIDES: Partial<Record<ShotType, Partial<Record<string, [number, number]>>>> = {
  pull: {
    batSwingPlane:  [25, 90],    // a cross-bat shot: the hands only approximate the bat, so level down to a diagonal still counts
    // Pull/hook: weight on back foot, front arm higher, big hip rotation, shoulder dips
    // A pull folds the front arm across the body. The 2D elbow angle collapses, so a wide
    // range keeps a real pull from scoring zero. The metric is also left out of the score.
    frontElbow:     [20, 150],
    headStability:  [0, 0.65],
    kneeFlex:       [120, 175],  // loaded, but a tall base at contact is still the shot
    shoulderLevel:  [5, 20],     // natural tilt playing a short ball
    hipRotation:    [30, 60],    // powerful rotation through the ball
    weightTransfer: [0.3, 0.6],  // weight stays back or only slightly transfers
  },
  cut: {
    batSwingPlane:  [50, 90],    // a cross-bat shot: the bat is meant to be near level
    frontElbow:     [80, 120],
    shoulderLevel:  [0, 15],
    hipRotation:    [15, 40],
    weightTransfer: [0.3, 0.65],
  },
  sweep: {
    batSwingPlane:  [50, 90],    // a cross-bat shot: the bat is meant to be near level
    // Sweep: deep knee bend, front knee to the pitch, shoulder rotates hard
    kneeFlex:       [110, 145],
    frontElbow:     [70, 115],
    hipRotation:    [25, 55],
    weightTransfer: [0.55, 0.85],
  },
  defence: {
    // Dead bat defence: minimal hip rotation, head right over the ball, high elbow
    frontElbow:     [95, 130],
    kneeFlex:       [145, 170],
    hipRotation:    [5, 20],
    weightTransfer: [0.6, 0.85],
    headOverKnee:   [0, 0.15],  // tighter — head must be right over it
  },
  drive: {
    // An extended front-foot drive straightens both elbows. 157° and 168° are still the shot.
    frontElbow:     [90, 175],
    backElbow:      [55, 175],
    // A braced front knee is bent, not locked. About 129° is a normal front-foot drive.
    kneeFlex:       [110, 170],
    hipRotation:    [25, 50],
    weightTransfer: [0.65, 0.9],
    // From the side the front shoulder drops as the chest opens through the ball.
    shoulderLevel:  [0, 45],
  },
  leave: {
    // Leave: balanced, minimal movement, head still, weight centred
    kneeFlex:       [150, 170],
    hipRotation:    [0, 10],
    weightTransfer: [0.4, 0.6],
    headStability:  [0, 0.08],  // extra still on a leave
  },
};

export // Worked out but not scored: from one side-on camera these two cannot be told apart from noise.
// Hip rotation happens around the spine, towards and away from the camera, and wrist cock needs
// the bat, which the body tracker cannot see. A textbook position scored near zero on both.
const NOT_SCORED = ['hipRotation', 'wristCock'];

// Measures that say nothing about a shot are left out of its score
/** Tips that replace the drive wording when the shot is not a drive. */
const SHOT_TIPS: Partial<Record<ShotType, Partial<Record<string, string>>>> = {
  pull: {
    frontElbow: 'For a pull, the front elbow stays lower while the shoulders tilt. Do not chase a high straight elbow.',
    batSwingPlane: 'A pull is played across the line. Let the bat come through level, not straight down.',
    shoulderLevel: 'A pull tilts the shoulders. Level shoulders are for a straight drive, not this shot.',
    headOverKnee: 'On a pull the head stays over the back foot, not the front knee.',
    weightTransfer: 'On a pull, move back and across. Keep the weight on the back foot.',
  },
  cut: {
    frontElbow: 'For a cut, the front elbow is lower and the bat is thrown at the ball. A high elbow is a drive shape.',
    batSwingPlane: 'A cut is a cross-bat shot. The bat is meant to be nearer level than vertical.',
  },
  sweep: {
    frontElbow: 'A sweep reaches out with a low front elbow as the front knee drops. A high elbow is not the shape.',
    kneeFlex: 'A sweep needs a deep bend in the front knee. Standing tall is a drive, not a sweep.',
  },
  defence: {
    batSwingPlane: 'In defence the bat stays straight and close to the pad. There is no full swing.',
    frontElbow: 'Defence uses a soft, high front elbow and a short push, not a full drive.',
  },
  drive: {
    kneeFlex: 'A flexed front knee is normal in a front-foot drive. Brace it as it lands, rather than locking it straight.',
  },
};

const SHOT_SKIPS: Partial<Record<ShotType, string[]>> = {
  // Back foot shots: the head is not meant to be over the front knee
  // The front elbow's 2D angle collapses as the shoulders turn, and the head is not over the front knee.
  pull: ['frontElbow'],
  cut: [],
  // No shot is played, so there is nothing to measure in the arms or bat
  leave: ['frontElbow', 'backElbow', 'wristCock', 'batSwingPlane'],
};

const METRICS: Record<Mode, MetricDef[]> = {
  // Bowling is measured at the moment of release, not averaged over the run-up (see bowlingAnalysis)
  bowling: [
    // Portus et al. 2004: the front knee at release is about 150°, give or take 20°. A braced
    // leg can still be straighter than that, so the top of the range stays at straight.
    { key: 'frontKnee', label: 'Front knee brace', unit: '°', ideal: [130, 180], best: 150, tolerance: 25,
      tip: 'Land on a firm front leg, around 150° at the knee, to transfer momentum into the ball.' },
    // About 10° of what looks like a bend is pose-estimation error, so 159° is still a straight arm.
    { key: 'armStraightness', label: 'Bowling arm straightness', unit: '°', ideal: [150, 180], best: 170, tolerance: 20,
      tip: 'Keep the bowling arm as straight as possible from shoulder height to release.' },
    { key: 'armUpright', label: 'Arm position at release', unit: '°', ideal: [0, 20], best: 5, tolerance: 35,
      tip: 'Release with the arm at the top of its arc, close to vertical from the side. Letting go early or late costs bounce and accuracy.' },
    { key: 'trunkTilt', label: 'Forward lean at release', unit: '°', ideal: [5, 25], tolerance: 20,
      tip: 'Bowl over a braced front leg with a moderate forward lean of the trunk. Staying upright or collapsing forward both lose pace.' },
    { key: 'headStability', label: 'Head stability', unit: '', ideal: [0, 0.15], tolerance: 0.35,
      tip: 'Keep your eyes level and your head steady over your body through the delivery stride.' },
  ],
  batting: [
    // ── Existing metrics (now shot-type aware) ────────────────────────────
    { key: 'frontElbow', label: 'Front elbow height', unit: '°', ideal: [90, 130], tolerance: 40,
      tip: 'Lead with a high front elbow — it keeps the bat face straight and the shot controlled.' },
    { key: 'kneeFlex', label: 'Knee flex', unit: '°', ideal: [140, 165], tolerance: 30,
      tip: 'Maintain a slight bend at the knees so you can move powerfully in either direction.' },
    { key: 'headOverKnee', label: 'Head over the front foot', unit: '', ideal: [0, 0.3], tolerance: 0.6,
      tip: 'Get your head over the foot that carries your weight. On a front-foot shot that is the front foot; on a back-foot shot it is the back foot.' },
    { key: 'shoulderLevel', label: 'Shoulder alignment', unit: '°', ideal: [0, 10], tolerance: 20,
      tip: 'Level shoulders at the point of contact give you the most control over shot direction.' },
    { key: 'headStability', label: 'Head stability', unit: '', ideal: [0, 0.15], tolerance: 0.35,
      tip: 'A still head is the single biggest predictor of clean contact — keep your eyes locked on the ball.' },
    // ── New metrics ────────────────────────────────────────────────────────
    { key: 'hipRotation', label: 'Hip rotation', unit: '°', ideal: [20, 50], tolerance: 25,
      tip: 'The hips drive power — rotate them through the ball before your arms extend.' },
    { key: 'weightTransfer', label: 'Weight transfer', unit: '', ideal: [0.55, 0.85], tolerance: 0.35,
      tip: 'Shift weight from back to front foot as you play — it converts momentum into shot power.' },
    { key: 'batSwingPlane', label: 'Bat angle from vertical', unit: '°', ideal: [0, 30], tolerance: 35,
      tip: 'The bat angle is how the bat comes down to meet the ball, from the top of the backlift to contact. What happens after contact does not count.' },
    { key: 'backElbow', label: 'Back elbow position', unit: '°', ideal: [60, 100], tolerance: 35,
      tip: 'A raised back elbow at the top of the backswing powers the downswing — don\'t let it collapse.' },
    { key: 'wristCock', label: 'Wrist cock', unit: '°', ideal: [100, 145], tolerance: 35,
      tip: 'Cocked wrists at the top of backswing store energy — release them through impact for timing.' },
  ],
};

// What a camera looking straight down the pitch can see. Side-on shows the knee, the arm coming
// over and the forward lean; front-on shows arm height, side bend, the head and alignment.
const FRONT_METRICS: Record<Mode, MetricDef[]> = {
  bowling: [
    { key: 'armHeight', label: 'Arm height at release', unit: '°', ideal: [0, 25], best: 10, tolerance: 30,
      tip: 'Release with a high arm, close to vertical and brushing past your ear. A low arm loses bounce.' },
    { key: 'sideBend', label: 'Side bend at release', unit: '°', ideal: [5, 30], best: 15, tolerance: 25,
      tip: 'Stay tall through release. A big sideways bend of the trunk is linked with lower back injury.' },
    { key: 'headLevel', label: 'Eyes level at release', unit: '°', ideal: [0, 12], tolerance: 25,
      tip: 'Keep your head upright and your eyes level on the target. A tilted head pulls the line off.' },
    { key: 'frontFootLine', label: 'Front foot under the hips', unit: '', ideal: [0, 0.3], tolerance: 0.5,
      tip: 'Land the front foot in line with your hips and the target. Landing across or outside twists the body.' },
    { key: 'frontArm', label: 'Front arm close to the body', unit: '', ideal: [0, 0.35], tolerance: 0.5,
      tip: 'Pull the front arm down hard and close to your side. An arm that flies out wide drags the action off line.' },
    { key: 'headStability', label: 'Head stability', unit: '', ideal: [0, 0.15], tolerance: 0.35,
      tip: 'Keep your eyes level and your head steady over your body through the delivery stride.' },
  ],
  batting: [
    { key: 'headLevel', label: 'Eyes level at stance', unit: '°', ideal: [0, 8], tolerance: 20,
      tip: 'Set your eyes level in your stance so you judge line and length clearly.' },
    { key: 'eyesOnBall', label: 'Eyes on the ball at contact', unit: '°', ideal: [0, 25], tolerance: 35,
      tip: 'Look at the ball as it meets the bat. A head tilted down toward the ball at contact is what you want.' },
    { key: 'headOverFront', label: 'Head over the front foot', unit: '', ideal: [0, 0.3], tolerance: 0.5,
      tip: 'Get your head over the foot that carries your weight, in line with the ball. Front-foot shots use the front foot; back-foot shots use the back foot.' },
    { key: 'batSwingPlane', label: 'Bat angle from vertical', unit: '°', ideal: [0, 20], tolerance: 35,
      tip: 'The bat angle is how the bat comes down to meet the ball, from the top of the backlift to contact. What happens after contact does not count.' },
    { key: 'shoulderLevel', label: 'Shoulder alignment', unit: '°', ideal: [0, 12], tolerance: 20,
      tip: 'Level shoulders at contact give you the most control over the direction of the shot.' },
    { key: 'balance', label: 'Balanced base', unit: '', ideal: [0, 0.25], tolerance: 0.4,
      tip: 'Keep the whole body balanced from the start of the downswing, through contact, and just after. Falling, slipping, or the head falling away loses the shot.' },
    { key: 'headStability', label: 'Head stability', unit: '', ideal: [0, 0.12], tolerance: 0.3,
      tip: 'A still head is the single biggest help to clean contact. Keep your eyes locked on the ball.' },
  ],
};

export const METRICS_BY_VIEW: Record<View, Record<Mode, MetricDef[]>> = { side: METRICS, front: FRONT_METRICS };

/**
 * The definition of one measure (its target range, unit and tip) for a discipline, view and shot.
 * A saved analysis keeps only each measure's key, value and mark, so this is how its targets are
 * looked up again later. Null for a measure that no longer exists.
 */
export function metricDefFor(key: string, mode: Mode, view: View = 'side', shotType?: ShotType): MetricDef | null {
  const def = METRICS_BY_VIEW[view]?.[mode]?.find((d) => d.key === key);
  if (!def) return null;
  const ideal = mode === 'batting' && shotType ? SHOT_OVERRIDES[shotType]?.[key] : undefined;
  const tip = mode === 'batting' && shotType ? SHOT_TIPS[shotType]?.[key] : undefined;
  return { ...def, ...(ideal ? { ideal } : {}), ...(tip ? { tip } : {}) };
}

export function angleAt(a: Point, b: Point, c: Point) {
  const ab = Math.atan2(a.y - b.y, a.x - b.x);
  const cb = Math.atan2(c.y - b.y, c.x - b.x);
  const deg = Math.abs(((ab - cb) * 180) / Math.PI);
  return deg > 180 ? 360 - deg : deg;
}

function mid(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function dist(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Strict scoring. 100 is only for the best value. Anywhere else inside the acceptable range
 * scores between 85 and 100, falling as it moves towards the edge. Outside the range it falls
 * from 85 to 0 across the tolerance.
 */
export function scoreFor(value: number, [lo, hi]: [number, number], tolerance: number, best?: number) {
  if (!Number.isFinite(value)) return 0;
  const fallback = lo === 0 ? 0 : (lo + hi) / 2;
  const target = best !== undefined && best >= lo && best <= hi ? best : fallback;
  if (value >= lo && value <= hi) {
    const room = value < target ? target - lo : hi - target;
    const off = Math.abs(value - target);
    return Math.round(100 - (100 - ON_TARGET) * (room > 0 ? off / room : 0));
  }
  const off = value < lo ? lo - value : value - hi;
  return Math.round(Math.max(0, ON_TARGET - (ON_TARGET * off) / tolerance));
}

export function mean(values: number[]) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

// Per-frame metrics in pixel space (normalised coords would skew angles on non-square video).
// Returns null when the joints we need aren't confidently visible.
export function frameMetrics(lm: Landmark[], mode: Mode, hand: Hand, w: number, h: number) {
  const needed = [L.nose, L.lShoulder, L.rShoulder, L.lElbow, L.rElbow, L.lWrist, L.rWrist,
    L.lHip, L.rHip, L.lKnee, L.rKnee, L.lAnkle, L.rAnkle];
  if (needed.some((i) => (lm[i]?.visibility ?? 0) < MIN_VISIBILITY)) return null;

  const p = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  // A right-hander bowls/bats with the right arm and leads with the left side; mirror for left-handers.
  const front = hand === 'right'
    ? { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist, hip: L.lHip, knee: L.lKnee, ankle: L.lAnkle }
    : { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist, hip: L.rHip, knee: L.rKnee, ankle: L.rAnkle };
  const back = hand === 'right'
    ? { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist, hip: L.rHip }
    : { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist, hip: L.lHip };

  const shoulderMid = mid(p(L.lShoulder), p(L.rShoulder));
  const hipMid = mid(p(L.lHip), p(L.rHip));
  const shoulderWidth = Math.max(dist(p(L.lShoulder), p(L.rShoulder)), 1);
  const noseX = p(L.nose).x / shoulderWidth;

  if (mode === 'bowling') {
    const trunk = Math.abs((Math.atan2(shoulderMid.x - hipMid.x, hipMid.y - shoulderMid.y) * 180) / Math.PI);
    return {
      noseX,
      wristY: null,
      values: {
        frontKnee: angleAt(p(front.hip), p(front.knee), p(front.ankle)),
        armStraightness: angleAt(p(back.shoulder), p(back.elbow), p(back.wrist)),
        trunkTilt: trunk,
      } as Record<string, number>,
    };
  }

  // ── Batting metrics ────────────────────────────────────────────────────────
  const shoulderSlope = Math.abs(
    (Math.atan2(p(L.rShoulder).y - p(L.lShoulder).y, p(L.rShoulder).x - p(L.lShoulder).x) * 180) / Math.PI
  );

  // Hip rotation: angle of hip line relative to shoulder line (larger = more rotation through the shot)
  const shoulderAngle = Math.atan2(p(L.rShoulder).y - p(L.lShoulder).y, p(L.rShoulder).x - p(L.lShoulder).x);
  const hipAngle = Math.atan2(p(L.rHip).y - p(L.lHip).y, p(L.rHip).x - p(L.lHip).x);
  // Compared as lines, not directions: a line at 5° and one at 185° are the same line
  const lineGap = Math.abs(((shoulderAngle - hipAngle) * 180) / Math.PI) % 180;
  const hipRotation = Math.min(lineGap, 180 - lineGap);

  // Weight transfer: horizontal position of centre of mass (hipMid) relative to foot positions
  // 0 = fully back foot, 1 = fully front foot
  const frontAnkle = p(front.ankle);
  const backAnkle = p(hand === 'right' ? L.rAnkle : L.lAnkle);
  const footSpan = Math.abs(frontAnkle.x - backAnkle.x);
  const weightTransfer = footSpan > 10
    ? Math.min(1, Math.max(0, Math.abs(hipMid.x - backAnkle.x) / footSpan))
    : 0.5;

  // Bat angle: the hands sit one above the other on the handle, so the line between the wrists
  // follows the bat. 0° = bat straight up and down, 90° = bat level (a cross-bat shot).
  const wristLine = Math.abs(
    (Math.atan2(p(back.wrist).x - p(front.wrist).x, p(back.wrist).y - p(front.wrist).y) * 180) / Math.PI
  );
  const batSwingPlane = Math.min(wristLine, 180 - wristLine);

  // Back elbow: angle at back elbow joint — raised = good, collapsed = tip to improve
  const backElbow = angleAt(p(back.shoulder), p(back.elbow), p(back.wrist));

  // Wrist cock: angle between back forearm and the line of the bat (approximated by wrist-to-wrist)
  const wristCock = angleAt(p(back.elbow), p(back.wrist), p(front.wrist));

  return {
    noseX,
    wristY: p(back.wrist).y / h,  // normalised — used for phase detection
    values: {
      frontElbow:    angleAt(p(front.shoulder), p(front.elbow), p(front.wrist)),
      kneeFlex:      mean([
        angleAt(p(L.lHip), p(L.lKnee), p(L.lAnkle)),
        angleAt(p(L.rHip), p(L.rKnee), p(L.rAnkle)),
      ]),
      headOverKnee:  Math.abs(p(L.nose).x - p(front.knee).x) / shoulderWidth,
      shoulderLevel: Math.min(shoulderSlope, 180 - shoulderSlope),
      hipRotation:   Math.min(hipRotation, 90),
      weightTransfer,
      batSwingPlane,
      backElbow,
      wristCock,
    } as Record<string, number>,
  };
}

const SG = [-3, 12, 17, 12, -3];

/** Fills landmark gaps of up to three frames so a blink does not drop the joint. */
export function interpolateGaps(frames: Landmark[][], maxGap = 3): Landmark[][] {
  const out = frames.map((frame) => frame.map((point) => ({ ...point })));
  const count = out[0]?.length ?? 0;
  for (let joint = 0; joint < count; joint++) {
    let i = 0;
    while (i < out.length) {
      if ((out[i][joint]?.visibility ?? 0) >= MIN_VISIBILITY) { i++; continue; }
      const before = i - 1;
      while (i < out.length && (out[i][joint]?.visibility ?? 0) < MIN_VISIBILITY) i++;
      const after = i;
      const gap = after - before - 1;
      if (before >= 0 && after < out.length && gap > 0 && gap <= maxGap) {
        const a = out[before][joint];
        const b = out[after][joint];
        for (let step = 1; step <= gap; step++) {
          const t = step / (gap + 1);
          out[before + step][joint] = {
            x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t,
            z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * t,
            visibility: Math.min(a.visibility ?? 0, b.visibility ?? 0),
          };
        }
      }
    }
  }
  return out;
}

/** Savitzky–Golay (window 5, quadratic) on x and y. A half-resolution clip jitters less after this. */
export function smoothKeypoints(frames: Landmark[][]): Landmark[][] {
  if (frames.length < 5) return frames.map((frame) => frame.map((point) => ({ ...point })));
  const out = frames.map((frame) => frame.map((point) => ({ ...point })));
  const joints = frames[0]?.length ?? 0;
  for (let joint = 0; joint < joints; joint++) {
    for (let i = 2; i < frames.length - 2; i++) {
      if ([-2, -1, 0, 1, 2].some((k) => (frames[i + k][joint]?.visibility ?? 0) < MIN_VISIBILITY)) continue;
      let x = 0, y = 0;
      for (let k = -2; k <= 2; k++) {
        x += SG[k + 2] * frames[i + k][joint].x;
        y += SG[k + 2] * frames[i + k][joint].y;
      }
      out[i][joint] = { ...out[i][joint], x: x / 35, y: y / 35 };
    }
  }
  return out;
}

/** Gap-fill then smooth. Both the page and the clip script score this, not the raw points. */
export function prepareFrames(frames: Landmark[][]): Landmark[][] {
  return smoothKeypoints(interpolateGaps(frames));
}

/**
 * Every threshold the camera-view detector uses, in one place. A batter stands side-on to the bowler, so a FRONT-ON camera
 * (the bowler's end) sees the face and narrow, overlapping shoulders with the feet one behind the other, and a SIDE-ON
 * camera sees a profile, the full chest and feet spread across the frame.
 */
export const VIEW_CALIBRATION = {
  /** Eyes and ears count as seen above this visibility. */
  seen: 0.5,
  /** Face: nose offset from the ear midpoint / ear distance. Below this, with both eyes seen and the nose between the ears, the face is toward the camera. */
  noseOffsetFront: 0.35,
  /** Feet: horizontal ankle spread / leg length. At or below FRONT the feet are one behind the other, at or above SIDE they spread across the frame. */
  feetFront: 0.22, feetSide: 0.42,
  /** Shoulders (weak): width / trunk length. Narrow reads front-on, wide reads side-on. */
  shouldersFront: 0.65, shouldersSide: 0.9,
  /** Weights of the combined score (face, feet, shoulders); positive is front-on. */
  weights: { face: 0.5, feet: 0.35, shoulders: 0.15 },
  /** A signal counts as decisive at or beyond this magnitude (-1..1). */
  decisive: 0.5,
  /** Stance window: the swing or run-up starts when wrist speed (trunk lengths per frame) reaches this share of its peak. */
  swingStart: 0.4, minPeakSpeed: 0.05,
  /** With the contact time known, the stance is the quiet period from this long before contact to this long before contact. */
  stanceBeforeContact: { from: 1.1, to: 0.4 },
  /** With no clear swing, the first share of the clip is the stance. */
  stanceShare: 0.3, minStance: 3,
} as const;

export type ViewReading = {
  view: View; confident: boolean;
  /** Shoulder width / trunk length. 0 means too few readable frames. */
  ratio: number;
  /** -1 side-on .. +1 front-on, per signal and combined. */
  face: number; feet: number; shoulders: number; score: number;
  /** Frames used: the stance, never the contact frame. */
  frames: number;
};

/**
 * A frame counts for view detection when both shoulders and at least one hip are seen. From front-on the far hip is
 * often hidden (visibility 0.15 to 0.22), so asking for both hips dropped every real stance frame.
 */
export function viewVisible(lm: Landmark[]) {
  return visible(lm, L.lShoulder, L.rShoulder) && (visible(lm, L.lHip) || visible(lm, L.rHip));
}
/** The hip to measure from: the midpoint when both are seen, else the one that is. */
function viewHip(lm: Landmark[], w: number, h: number): Point {
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const l = visible(lm, L.lHip), r = visible(lm, L.rHip);
  return l && r ? mid(px(L.lHip), px(L.rHip)) : l ? px(L.lHip) : px(L.rHip);
}
function viewTorso(lm: Landmark[], w: number, h: number) {
  if (!viewVisible(lm)) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  return Math.max(1, dist(mid(px(L.lShoulder), px(L.rShoulder)), viewHip(lm, w, h)));
}

export type ViewTiming = {
  /** Seconds for each frame */
  times: number[];
  /** When the ball is struck or released, from the far path's contact finder. Null or missing: unknown. */
  contactTime?: number | null;
  /** When the bowler starts the run-up. Stance is read from here, not from a fixed window before contact. */
  stanceFrom?: number | null;
  /** When the bowler jumps. Stance ends here when that jump was seen. */
  liftAt?: number | null;
};

/**
 * The frames used to read the view, never the contact frame.
 * With the contact time known: the quiet period from 1.1 s to 0.4 s before it (before swing onset).
 * Otherwise: the frames before wrist speed first reaches 40% of its peak, or the first 30% of the clip.
 */
export function stanceFrames(frames: Landmark[][], w: number, h: number, timing?: ViewTiming, far = false): Landmark[][] {
  const C = VIEW_CALIBRATION;
  if (timing && timing.stanceFrom != null && Number.isFinite(timing.stanceFrom) && timing.times.length === frames.length) {
    const end = timing.liftAt != null && Number.isFinite(timing.liftAt) && timing.liftAt > timing.stanceFrom
      ? timing.liftAt
      : (timing.contactTime != null && Number.isFinite(timing.contactTime) ? timing.contactTime : timing.times[timing.times.length - 1]);
    const stance = frames.filter((_, i) => timing.times[i] >= timing.stanceFrom! && timing.times[i] < end);
    if (stance.length) return stance;
  }
  if (timing && timing.contactTime != null && Number.isFinite(timing.contactTime) && timing.times.length === frames.length) {
    const from = timing.contactTime - C.stanceBeforeContact.from, to = timing.contactTime - C.stanceBeforeContact.to;
    const quiet = frames.filter((_, i) => timing.times[i] >= from && timing.times[i] <= to);
    if (quiet.filter(viewVisible).length >= C.minStance) return quiet;
  }
  // A normal clip still needs both hips, as it did before the far read. One hip is enough only on that read.
  const torso = (lm: Landmark[]) => (!far && !coreVisible(lm) ? null : viewTorso(lm, w, h));
  const speeds: number[] = [];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    const t = torso(b) ?? torso(a);
    if (!t) { speeds.push(0); continue; }
    const d = (k: number) => Math.hypot((b[k].x - a[k].x) * w, (b[k].y - a[k].y) * h);
    speeds.push(Math.max(d(L.lWrist), d(L.rWrist)) / t);
  }
  const peak = Math.max(0, ...speeds);
  const fallback = Math.max(C.minStance, Math.floor(frames.length * C.stanceShare));
  if (peak >= C.minPeakSpeed) {
    const start = speeds.findIndex((v) => v >= peak * C.swingStart) + 1;
    if (start >= C.minStance) return frames.slice(0, start);
  }
  return frames.slice(0, Math.min(frames.length, fallback));
}

const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
const lerp = (v: number, front: number, side: number) => clamp1(1 - 2 * ((v - front) / (side - front)));

/**
 * Which way the camera looks at the player, from the stance frames (median over them, so the same clip always gives the same answer).
 * Face is the main signal, feet the second, shoulders a weak tie-breaker. Confident only when face and feet agree; otherwise ask.
 */
export function detectView(frames: Landmark[][], w: number, h: number, timing?: ViewTiming, far = false): ViewReading {
  const C = VIEW_CALIBRATION;
  // A far-distance face reads further off the ear midpoint. Everyone else keeps the measured 0.35 limit.
  const noseLimit = far ? 0.45 : C.noseOffsetFront;
  const stance = stanceFrames(frames, w, h, timing, far);
  const ratios: number[] = [], faces: number[] = [], feet: number[] = [];
  for (const lm of stance) {
    if (!(far ? viewVisible(lm) : coreVisible(lm))) continue;
    const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
    const torso = viewTorso(lm, w, h) ?? 1;
    ratios.push(dist(px(L.lShoulder), px(L.rShoulder)) / torso);
    // Face: 1 toward the camera, -1 in profile, 0 when the face is not readable
    const seen = (i: number) => (lm[i].visibility ?? 0) > C.seen;
    const eyes = seen(FACE.lEye) && seen(FACE.rEye);
    const ears = seen(FACE.lEar) && seen(FACE.rEar);
    if (ears) {
      const lo = Math.min(lm[FACE.lEar].x, lm[FACE.rEar].x) * w, hi = Math.max(lm[FACE.lEar].x, lm[FACE.rEar].x) * w;
      const span = hi - lo;
      if (span > 1) {
        const nx = lm[L.nose].x * w;
        const offset = Math.abs(nx - (lo + hi) / 2) / span;
        faces.push(eyes && nx >= lo && nx <= hi && offset < noseLimit ? 1 : -1);
      } else faces.push(0);
    } else if (seen(L.nose) && (seen(FACE.lEar) || seen(FACE.rEar) || seen(FACE.lEye) || seen(FACE.rEye))) faces.push(-1);
    else faces.push(0);
    const leg = Math.max(1, dist(viewHip(lm, w, h), mid(px(L.lAnkle), px(L.rAnkle))));
    feet.push(Math.abs(px(L.lAnkle).x - px(L.rAnkle).x) / leg);
  }
  if (ratios.length < C.minStance) return { view: 'side', confident: false, ratio: 0, face: 0, feet: 0, shoulders: 0, score: 0, frames: ratios.length };
  const ratio = median(ratios);
  const face = faces.length ? median(faces) : 0;
  const feetSignal = lerp(median(feet), C.feetFront, C.feetSide);
  const shoulders = lerp(ratio, C.shouldersFront, C.shouldersSide);
  const score = C.weights.face * face + C.weights.feet * feetSignal + C.weights.shoulders * shoulders;
  const view: View = score > 0 ? 'front' : 'side';
  const faceCall = Math.abs(face) >= C.decisive ? Math.sign(face) : 0;
  const feetCall = Math.abs(feetSignal) >= C.decisive ? Math.sign(feetSignal) : 0;
  const confident = faceCall !== 0 && faceCall === feetCall;
  return { view, confident, ratio, face, feet: feetSignal, shoulders, score, frames: ratios.length };
}

/**
 * The chosen view is always what gets scored. A hint is only added when the shoulders clearly
 * contradict that choice, and the hint says which way. A clear picture never switches in silence.
 */
export function resolveView(chosen: View, detected: { view: View; confident: boolean }): { view: View; hint: string | null } {
  if (!detected.confident || detected.view === chosen) return { view: chosen, hint: null };
  return {
    view: chosen,
    hint: detected.view === 'front' ? 'This looks front-on. Switch?' : 'This looks side-on. Switch?',
  };
}

const torsoOf = (lm: Landmark[], w: number, h: number) => {
  if (!coreVisible(lm)) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  return Math.max(1, dist(mid(px(L.lShoulder), px(L.rShoulder)), mid(px(L.lHip), px(L.rHip))));
};

/** Trunk length from the joint positions alone: the shoulder and hip midpoints, whatever their visibility. Null only when they coincide. */
function trunkByPosition(lm: Landmark[] | undefined, w: number, h: number): number | null {
  if (!lm) return null;
  const a = lm[L.lShoulder], b = lm[L.rShoulder], c = lm[L.lHip], d = lm[L.rHip];
  if (!a || !b || !c || !d) return null;
  const v = Math.hypot(((a.x + b.x) / 2 - (c.x + d.x) / 2) * w, ((a.y + b.y) / 2 - (c.y + d.y) / 2) * h);
  return v > 1 ? v : null;
}

export type FramePick = { frame: number; confidence: ScoreConfidence };

/**
 * Release is the first high, near-vertical peak of the bowling wrist.
 * A later peak 0.2s or more after that is the follow-through. A collapsed
 * trunk is ignored. If the arm is too short in the picture to pass the
 * straight-arm test, the highest wrist after the run-up is used instead.
 */
export function findRelease(frames: Landmark[][], hand: Hand, w: number, h: number, times?: number[]): FramePick | null {
  const arm = hand === 'right'
    ? { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist }
    : { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist };
  const px = (lm: Landmark[], i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const clock = times && times.length === frames.length ? times : frames.map((_, i) => i / 30);
  const duration = clock.length >= 2 ? Math.max(0, (clock[clock.length - 1] ?? 0) - (clock[0] ?? 0)) : 0;
  const at = (i: number) => (clock[i] ?? 0) - (clock[0] ?? 0);
  const early = (i: number) => duration >= 1 && at(i) < 0.35;
  const torsoPx = (lm: Landmark[]) => {
    if (!visible(lm, L.lShoulder, L.rShoulder, L.lHip, L.rHip)) return null;
    return Math.hypot(
      ((lm[L.lShoulder].x + lm[L.rShoulder].x) / 2 - (lm[L.lHip].x + lm[L.rHip].x) / 2) * w,
      ((lm[L.lShoulder].y + lm[L.rShoulder].y) / 2 - (lm[L.lHip].y + lm[L.rHip].y) / 2) * h,
    );
  };
  const torsos = frames.map(torsoPx).filter((value): value is number => value != null && value > 1);
  const medianTorso = torsos.length ? [...torsos].sort((a, b) => a - b)[Math.floor(torsos.length / 2)] : 1;

  const sample = (i: number) => {
    const lm = frames[i];
    if (!lm || !visible(lm, arm.shoulder, arm.wrist)) return null;
    const torso = torsoPx(lm);
    if (torso == null || torso < medianTorso * 0.7) return null;
    const wrist = px(lm, arm.wrist);
    const shoulder = px(lm, arm.shoulder);
    const dy = shoulder.y - wrist.y;
    const reach = dist(wrist, shoulder) / torso;
    const elbow = visible(lm, arm.elbow) ? angleAt(shoulder, px(lm, arm.elbow), wrist) : null;
    const angle = Math.abs((Math.atan2(wrist.x - shoulder.x, dy) * 180) / Math.PI);
    const extended = dy > torso * 0.08 && (reach >= 0.28 || (elbow != null && elbow >= 130));
    return { dy, angle, extended };
  };

  const peaks: number[] = [];
  for (let i = 1; i < frames.length - 1; i++) {
    const here = sample(i);
    const prev = sample(i - 1);
    const next = sample(i + 1);
    if (!here || here.dy <= 0) continue;
    if (prev && here.dy < prev.dy - medianTorso * 0.04) continue;
    if (next && next.dy > here.dy + medianTorso * 0.03) continue;
    peaks.push(i);
  }

  // The delivery stride is when the feet are spread. A high hand in the run-up, before that
  // spread, is not the release. If the feet never spread, a front foot that comes down out of
  // the jump marks the same moment.
  const frontAnkle = hand === 'right' ? L.lAnkle : L.rAnkle;
  const backAnkle = hand === 'right' ? L.rAnkle : L.lAnkle;
  const feet: { i: number; sep: number; frontY: number }[] = [];
  frames.forEach((lm, i) => {
    if (!lm || !visible(lm, frontAnkle, backAnkle)) return;
    feet.push({ i, sep: dist(px(lm, frontAnkle), px(lm, backAnkle)), frontY: px(lm, frontAnkle).y });
  });
  let stride: { start: number; end: number } | null = null;
  if (feet.length >= 5) {
    const seps = feet.map((foot) => foot.sep).sort((a, b) => a - b);
    const medSep = seps[Math.floor(seps.length / 2)] ?? 0;
    const maxSep = seps[seps.length - 1] ?? 0;
    if (maxSep > medSep * 1.45 && maxSep > medSep + medianTorso * 0.35) {
      const inside = feet.filter((foot) => foot.sep >= maxSep * 0.72);
      if (inside.length >= 2) stride = { start: inside[0].i, end: inside[inside.length - 1].i };
    } else {
      const ys = feet.map((foot) => foot.frontY).sort((a, b) => a - b);
      const lifted = (ys[ys.length - 1] ?? 0) - (ys[0] ?? 0);
      // A small rise and fall of the foot is not a jump. The run-up has the front foot clearly off the ground.
      if (lifted > medianTorso * 0.65) {
        const down = (ys[ys.length - 1] ?? 0) - lifted * 0.25;
        const plant = feet.find((foot) => foot.frontY >= down);
        if (plant && plant.i > 2) stride = { start: plant.i, end: frames.length - 1 };
      }
    }
  }
  const inStride = (i: number) => stride == null || (i >= stride.start && i <= stride.end);
  const isVertical = (i: number) => {
    const armAt = sample(i);
    return armAt != null && armAt.extended && armAt.angle <= 55;
  };
  const inWindow = peaks.filter((i) => inStride(i) && isVertical(i));
  const vertical = inWindow.length > 0 ? inWindow : peaks.filter(isVertical);
  const later = vertical.some((i) => !early(i));
  const usable = vertical.filter((i) => !(early(i) && (later || duration >= 1)));
  if (usable.length > 0) {
    const tallest = Math.max(...usable.map((i) => sample(i)?.dy ?? 0));
    // Inside a clear stride the first near-vertical peak is the release, and a peak 0.2s
    // later is the follow-through. Without a stride, only a peak close to the tallest counts,
    // so a lower pump in the run-up is left out.
    const fraction = stride && inWindow.length > 0 ? 0.82 : 0.9;
    const strong = usable.filter((i) => (sample(i)?.dy ?? 0) >= tallest * fraction);
    const first = (strong.length > 0 ? strong : usable)[0];
    return { frame: first, confidence: 'high' };
  }

  let fallback = -1;
  let best = -Infinity;
  frames.forEach((_, i) => {
    if (duration >= 1 && early(i)) return;
    const armAt = sample(i);
    if (!armAt || armAt.dy <= best) return;
    best = armAt.dy;
    fallback = i;
  });
  // A short or foreshortened arm never passes the straight-arm test. The highest wrist after the run-up is still the release, at medium confidence.
  if (fallback >= 0 && best > medianTorso * 0.04) return { frame: fallback, confidence: 'medium' };
  return null;
}

export function findReleaseFrame(frames: Landmark[][], hand: Hand, w: number, h: number, times?: number[]): number | null {
  return findRelease(frames, hand, w, h, times)?.frame ?? null;
}

/**
 * Contact is on the downswing after the first backlift, at or just before the hand is fastest.
 * The finish can be faster, so a later swing is not used once the first downswing has peaked.
 */
/** Seconds after the last pan frame in which the wrist is not read: the picture is still settling (measured: 0.8 s covers IMG_1002 and leaves IMG_1010's stroke) */
export const PAN_QUIET = 0.8;

/** What the last findContact call did: which branch, what it picked, and the window it ignored. For logs and the local diagnostic. */
export type ContactTrace = { branch: string; windows?: { start: number; end: number }[]; frame: number; time: number; confidence: ScoreConfidence; windowStart: number | null; windowEnd: number | null;
  /** Body-rotation candidates: time, rate (per second) and the shoulder width in trunks at that frame */
  candidates?: { time: number; rate: number; width: number }[];
  /** Whether the shoulder-width (shoulders closed) branch ran, and if not why */
  note?: string;
  /** The camera view the pick was made for (always the one the user chose) and which body logic ran */
  view?: View;
  logic?: 'front-width' | 'side-angle';
  /** Drive shots: where the hands arrived at the front shoulder, where the downswing was fastest, and which was used */
  drive?: { arrivalFrame: number; arrivalTime: number; peakFrame: number | null; peakTime: number | null; chosen: 'arrival' | 'peak-speed'; why: string } };
export let lastContactTrace: ContactTrace | null = null;
/** A hidden stretch shorter than this is bridged by a straight line between the wrist points either side of it */
const BRIDGE_SECONDS = 0.35;
/** A drive's arrival frame may not come later than the fastest downswing by more than this */
const DRIVE_LATE_SECONDS = 0.08;

/**
 * Pan samples grouped into clusters: flags within 0.2 s of each other are one pan or zoom. Each cluster has its
 * own quiet window (its span plus PAN_QUIET); there is never one window from the first flag to the last, because
 * a later camera move would then cover a stroke that sits between the two.
 */
export function panWindows(panTimes?: number[]): { start: number; end: number }[] {
  if (!panTimes || panTimes.length === 0) return [];
  const sorted = [...panTimes].sort((x, y) => x - y);
  const out: { start: number; end: number }[] = [];
  let start = sorted[0], end = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] - end <= 0.2) end = sorted[i];
    else { out.push({ start, end: end + PAN_QUIET }); start = sorted[i]; end = sorted[i]; }
  }
  out.push({ start, end: end + PAN_QUIET });
  return out;
}

export function findContact(frames: Landmark[][], hand: Hand, w: number, h: number, times?: number[], shot?: ShotType, panTimes?: number[], view: View = 'side', far = false): FramePick {
  const wrist = hand === 'right' ? L.rWrist : L.lWrist;
  const n = frames.length;
  if (n === 0) return { frame: 0, confidence: 'low' };
  const clock = times && times.length === n ? times : frames.map((_, i) => i / 30);
  const windows = panWindows(panTimes);
  // Pan windows, the drive peak check, gap bridging and the body fallback belong to the far read.
  // A normal clip keeps the contact rules from before that work.
  const farRead = far || windows.length > 0;
  const firstPan = windows.length ? windows[0].start : Infinity;
  const lastPan = windows.length ? windows[windows.length - 1].end - PAN_QUIET : -Infinity;
  const quiet = (i: number): boolean => {
    const t = clock[i] ?? 0;
    return windows.some((win) => t >= win.start && t <= win.end);
  };
  // Every exit goes through here: it keeps the pick out of the quiet window and records what happened
  let bodyCandidates: { time: number; rate: number; width: number }[] | undefined;
  let bodyNote: string | undefined;
  let bodyLogic: 'front-width' | 'side-angle' | undefined;
  let driveTrace: ContactTrace['drive'];
  let drivePeakNote = '';
  const finish = (pick: FramePick, branch: string): FramePick => {
    let out = pick;
    if (windows.length && quiet(out.frame)) {
      // The wrist gave a pick inside the window: that is the edge of the pan, not the stroke. Read the body instead.
      const body = bodyContact();
      out = body ?? { frame: out.frame, confidence: 'low' };
      branch += body ? '+body-rotation' : '+unusable-in-window';
    }
    lastContactTrace = {
      branch, frame: out.frame, time: clock[out.frame] ?? 0, confidence: out.confidence,
      windowStart: windows.length ? firstPan : null, windowEnd: windows.length ? lastPan + PAN_QUIET : null,
      windows: windows.map((win) => ({ start: Math.round(win.start * 1000) / 1000, end: Math.round(win.end * 1000) / 1000 })),
      candidates: bodyCandidates, note: bodyNote, view, logic: bodyLogic, drive: driveTrace,
    };
    return out;
  };
  // With no usable wrist around the stroke, contact is the fastest trunk turn outside the pan window: the shoulder
  // line turning (and its separation from the hip line), plus the shoulders opening or closing to the camera.
  function bodyContact(): FramePick | null {
    const ok = (lm: Landmark[] | undefined, ...ids: number[]) => !!lm && ids.every((id) => (lm[id]?.visibility ?? 0) >= MIN_VISIBILITY);
    const turn: ({ sep: number; width: number } | null)[] = frames.map((lm, i) => {
      if (quiet(i) || !ok(lm, L.lShoulder, L.rShoulder)) return null;
      const sx = (lm[L.rShoulder].x - lm[L.lShoulder].x) * w;
      const sy = (lm[L.rShoulder].y - lm[L.lShoulder].y) * h;
      let sep = Math.atan2(sy, sx);
      if (ok(lm, L.lHip, L.rHip)) {
        sep -= Math.atan2((lm[L.rHip].y - lm[L.lHip].y) * h, (lm[L.rHip].x - lm[L.lHip].x) * w);
      }
      return { sep, width: Math.hypot(sx, sy) / Math.max(trunk, 1) };
    });
    // The view is the one the user chose and is never inferred from the batter's turn. Front view reads the shoulder
    // width only; side view reads the shoulder angle only.
    // Front view: the shoulders close (width near zero) as the trunk turns, then open again through the hit.
    // Contact is where they start to open fast, just after the closed moment. The shoulder angle is not used here:
    // it is noisy at that moment and its peak lands in the follow-through.
    // The far shoulder is hidden exactly when the shoulders are closed, so one clear shoulder is enough for the width
    // (the model still places the other). A single missing frame between two good ones is filled by a straight line.
    const widthAt: (number | null)[] = frames.map((lm, i) => {
      if (quiet(i) || !lm) return null;
      const lv = lm[L.lShoulder]?.visibility ?? 0;
      const rv = lm[L.rShoulder]?.visibility ?? 0;
      if (Math.max(lv, rv) < 0.3) return null;
      return Math.hypot((lm[L.rShoulder].x - lm[L.lShoulder].x) * w, (lm[L.rShoulder].y - lm[L.lShoulder].y) * h) / Math.max(trunk, 1);
    });
    for (let i = 1; i < n - 1; i++) {
      const before = widthAt[i - 1];
      const after = widthAt[i + 1];
      if (widthAt[i] == null && !quiet(i) && before != null && after != null) widthAt[i] = (before + after) / 2;
    }
    const wide = widthAt.map((v, i) => (v != null && i >= lo && i <= hi ? { i, width: v } : null)).filter((v): v is { i: number; width: number } => v !== null);
    if (view === 'front') {
    bodyLogic = 'front-width';
    bodyCandidates = wide.map((v) => ({ time: clock[v.i] ?? 0, rate: 0, width: v.width }));
    if (wide.length < 6) bodyNote = `width branch skipped: only ${wide.length} usable shoulder frames`;
    if (wide.length >= 6) {
      const widths = wide.map((v) => v.width).sort((a, b) => a - b);
      const typical = widths[Math.floor(widths.length / 2)];
      const narrowest = widths[0];
      if (!(typical > 0 && narrowest < typical * 0.4)) {
        bodyNote = `width branch skipped: narrowest ${narrowest.toFixed(2)} is not below 40% of median ${typical.toFixed(2)}`;
      } else {
        bodyNote = 'width branch ran';
        // The last frame of the narrow stretch, then the fastest opening within 0.4 s after it
        let low = wide.findIndex((v) => v.width <= narrowest * 1.15);
        for (let k = low; k < wide.length && wide[k].width <= narrowest * 1.15; k++) low = k;
        const opening: { i: number; rate: number }[] = [];
        for (let k = low + 1; k < wide.length && (clock[wide[k].i] ?? 0) - (clock[wide[low].i] ?? 0) <= 0.4; k++) {
          const dt = Math.max(1 / 240, (clock[wide[k].i] ?? 0) - (clock[wide[k - 1].i] ?? 0));
          if (dt > 0.3) break;
          opening.push({ i: wide[k - 1].i, rate: (wide[k].width - wide[k - 1].width) / dt });
        }
        bodyCandidates = bodyCandidates.map((c) => ({ ...c, rate: opening.find((o) => (clock[o.i] ?? 0) === c.time)?.rate ?? 0 }));
        if (opening.length > 0) {
          const best = opening.reduce((a, b) => (b.rate > a.rate ? b : a));
          if (best.rate > 0) return { frame: best.i, confidence: 'medium' };
        }
        return { frame: wide[low].i, confidence: 'low' };
      }
    }
    // Front view never falls through to the side-view shoulder angle
    return null;
    }
    bodyLogic = 'side-angle';
    bodyNote = 'side view: shoulder angle';
    const rates: { i: number; rate: number }[] = [];
    let prev = -1;
    for (let i = lo; i <= hi; i++) {
      const here = turn[i];
      if (!here) continue;
      if (prev >= 0 && turn[prev]) {
        const dt = Math.max(1 / 240, (clock[i] ?? 0) - (clock[prev] ?? 0));
        if (dt <= 0.5) {
          let d = here.sep - (turn[prev] as { sep: number }).sep;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          rates.push({ i, rate: (Math.abs(d) + Math.abs(here.width - (turn[prev] as { width: number }).width)) / dt });
        }
      }
      prev = i;
    }
    if (rates.length < 3) return null;
    const peak = rates.reduce((a, b) => (b.rate > a.rate ? b : a));
    const sorted = [...rates].sort((a, b) => a.rate - b.rate);
    const median = sorted[Math.floor(sorted.length / 2)].rate;
    if (peak.rate <= 0) return null;
    return { frame: peak.i, confidence: peak.rate >= median * 1.5 ? 'medium' : 'low' };
  }
  const point = (i: number): Point | null => {
    const lm = frames[i];
    if (!lm || quiet(i) || (lm[wrist]?.visibility ?? 0) < MIN_VISIBILITY) return null;
    return { x: lm[wrist].x * w, y: lm[wrist].y * h };
  };
  const trunks = frames.map((lm) => (lm ? torsoOf(lm, w, h) : null)).filter((value): value is number => value != null && value > 1);
  const trunk = trunks.length ? [...trunks].sort((a, b) => a - b)[Math.floor(trunks.length / 2)] : h * 0.25;
  const heights = frames.map((lm) => playerSize(lm)).filter((value) => value > 0.05).sort((a, b) => a - b);
  const personPx = (heights.length ? heights[Math.floor(heights.length / 2)] : 0.3) * h;
  // A small figure is a noisy figure. Average the wrist over a wider window before reading its speed.
  const radius = personPx < 180 ? 2 : 0;
  const rawPts = frames.map((_, i) => point(i));
  // Bridge a short hidden stretch (not a pan) so one lost frame does not look like a new start. Far read only.
  if (farRead) {
    for (let i = 1; i < n - 1; i++) {
      if (rawPts[i] || quiet(i)) continue;
      const a = i - 1;
      let b = i;
      while (b < n && !rawPts[b] && !quiet(b)) b++;
      if (b >= n || !rawPts[a] || !rawPts[b] || quiet(b)) { i = Math.max(i, b); continue; }
      if ((clock[b] ?? 0) - (clock[a] ?? 0) <= BRIDGE_SECONDS) {
        for (let k = a + 1; k < b; k++) {
          const u = ((clock[k] ?? 0) - (clock[a] ?? 0)) / Math.max((clock[b] ?? 0) - (clock[a] ?? 0), 1e-6);
          rawPts[k] = { x: rawPts[a]!.x + (rawPts[b]!.x - rawPts[a]!.x) * u, y: rawPts[a]!.y + (rawPts[b]!.y - rawPts[a]!.y) * u };
        }
      }
      i = b;
    }
  }
  const smoothAt = (i: number): Point | null => {
    let sx = 0;
    let sy = 0;
    let count = 0;
    for (let k = -radius; k <= radius; k++) {
      const sample = rawPts[i + k];
      if (!sample) continue;
      sx += sample.x;
      sy += sample.y;
      count++;
    }
    return count > 0 ? { x: sx / count, y: sy / count } : null;
  };
  const yAt = (i: number): number | null => smoothAt(i)?.y ?? null;
  // A fixed margin, not a fraction of the clip. A trim can put contact near either end.
  const t0 = clock[0] ?? 0;
  const t1 = clock[n - 1] ?? t0;
  const span = Math.max(0, t1 - t0);
  const margin = span > 0.6 ? 0.15 : Math.min(0.15, span * 0.08);
  let lo = 0;
  let hi = n - 1;
  for (let i = 0; i < n; i++) {
    if ((clock[i] ?? 0) - t0 >= margin - 1e-6) { lo = i; break; }
  }
  for (let i = n - 1; i >= 0; i--) {
    if (t1 - (clock[i] ?? 0) >= margin - 1e-6) { hi = i; break; }
  }
  if (hi <= lo) { lo = 0; hi = n - 1; }
  // The first backlift leaves the stance and reaches its first high. A later, higher finish is not it.
  // A trim can start with the hands already up. That opening is the backlift; it does not have to be seen rising.
  const seenY: number[] = [];
  for (let i = 0; i < n; i++) {
    const y = yAt(i);
    if (y != null) seenY.push(y);
  }
  seenY.sort((a, b) => a - b);
  const handsHigh = seenY[0] ?? 0;
  const handsLow = seenY[seenY.length - 1] ?? handsHigh;
  let open = 0;
  while (open < n - 1 && yAt(open) == null) open++;
  const opening = yAt(open);
  let dropsSoon = false;
  if (opening != null) {
    for (let i = open; i < n && (clock[i] ?? 0) - (clock[open] ?? 0) <= 0.45; i++) {
      const y = yAt(i);
      if (y != null && y > opening + h * 0.05) { dropsSoon = true; break; }
    }
  }
  // Only a clip that opens high and then comes down is mid-backlift. A long rise is the backlift itself.
  const startedUp = opening != null
    && dropsSoon
    && handsLow - handsHigh > h * 0.04
    && handsLow - opening >= (handsLow - handsHigh) * 0.55;
  let lowY = yAt(lo) ?? opening ?? 0;
  let rising = startedUp;
  let top = startedUp ? open : lo;
  let topY = startedUp ? (opening ?? lowY) : lowY;
  let peakRise = 0;
  if (!startedUp) {
    for (let i = lo; i <= hi; i++) {
      const y = yAt(i);
      if (y == null) continue;
      if (!rising) {
        if (y >= lowY) { lowY = y; top = i; topY = y; continue; }
        if (lowY - y >= h * 0.045) { rising = true; top = i; topY = y; }
        continue;
      }
      const prev = yAt(i - 1);
      const rise = prev == null ? 0 : prev - y;
      if (rise > peakRise) peakRise = rise;
      if (y < topY) { topY = y; top = i; }
      const gained = lowY - topY;
      const stalled = gained > h * 0.05 && peakRise > h * 0.015 && rise < peakRise * 0.35 && i > top;
      if (stalled || y > topY + h * 0.04) break;
    }
  }
  if (startedUp || !rising) {
    // Hands already up, or they never left the stance into a clear lift. Take the first top, then the drop.
    top = startedUp ? open : lo;
    topY = yAt(top) ?? Infinity;
    for (let i = top; i <= hi; i++) {
      const y = yAt(i);
      if (y == null) continue;
      if (y < topY) { topY = y; top = i; }
      if (i > top && y > topY + h * 0.04) break;
    }
  }
  const speeds: { i: number; speed: number }[] = [];
  const end = Math.min(hi, top + Math.max(4, Math.round(n * 0.5)));
  for (let i = Math.max(1, top + 1); i <= end; i++) {
    const prev = smoothAt(i - 1);
    const here = smoothAt(i);
    // Once the downswing is under way, a hidden stretch ends the search: the best peak is the one just before it
    if (farRead && !here && speeds.length >= 2) break;
    if (!prev || !here) continue;
    const y = yAt(i);
    // Speed on the way down only. Movement while the hands are still at the top is the backlift.
    // A small dip off the top is still the backlift. The downswing has clearly left it.
    if (y == null || y < topY + h * 0.05) continue;
    const dt = Math.max(1 / 240, Math.abs((clock[i] ?? i) - (clock[i - 1] ?? i - 1)) || 1 / 30);
    const elapsed = (clock[i] ?? 0) - (clock[top] ?? 0);
    if (elapsed > 0.9 && speeds.length > 2) break;
    // Trunks per second, so a small figure is not a slower swing.
    speeds.push({ i, speed: dist(here, prev) / dt / trunk });
  }
  if (shot === 'drive') {
    const arrived = driveArrival();
    if (arrived != null && !farRead) return finish({ frame: arrived, confidence: 'medium' }, 'drive-arrival');
    if (arrived != null) {
      // The hands arriving at the front shoulder can come after the hit, with the arms folding into the follow-through.
      // Contact is not later than the fastest part of the downswing by more than DRIVE_LATE_SECONDS.
      // The backlift top comes before the arrival and the downswing between them: find it on the wrists directly,
      // because the back wrist is often too faint at the top for the speed search above to have started.
      let peakFrame: number | null = drivePeak(arrived);
      if (peakFrame == null && speeds.length > 0) {
        const top = speeds.reduce((a, b) => (b.speed > a.speed ? b : a));
        const band = speeds.filter((sample) => sample.i <= top.i && sample.speed >= top.speed * 0.9);
        peakFrame = (band.length > 0 ? band : [top]).reduce((a, b) => (a.i <= b.i ? a : b)).i;
      }
      const late = peakFrame != null && (clock[arrived] ?? 0) - (clock[peakFrame] ?? 0) > DRIVE_LATE_SECONDS;
      const frame = late && peakFrame != null ? levelBat(peakFrame) : arrived;
      driveTrace = {
        arrivalFrame: arrived, arrivalTime: clock[arrived] ?? 0, peakFrame, peakTime: peakFrame != null ? clock[peakFrame] ?? 0 : null,
        chosen: late ? 'peak-speed' : 'arrival',
        why: peakFrame == null ? `no downswing speed to compare: ${drivePeakNote || 'no wrist speed'}` : late ? `arrival is more than ${DRIVE_LATE_SECONDS} s after the fastest downswing` : 'arrival is within the limit of the fastest downswing',
      };
      return finish({ frame, confidence: 'medium' }, late ? 'drive-peak-speed' : 'drive-arrival');
    }
  }
  if (speeds.length === 0) {
    let frame = Math.min(hi, Math.max(lo, top));
    if (rising) frame = arrivalFrame(frame);
    frame = levelBat(frame);
    // No downswing was seen in the wrist at all: the wrist is hidden or too faint through the stroke
    if (farRead) {
      const body = bodyContact();
      if (body) return finish(body, 'no-downswing-speed:body-rotation');
    }
    return finish({ frame, confidence: 'medium' }, 'no-downswing-speed');
  }
  const peak = speeds.reduce((a, b) => (b.speed > a.speed ? b : a));
  const band = speeds.filter((sample) => sample.i <= peak.i && sample.speed >= peak.speed * 0.9);
  let best = (band.length > 0 ? band : [peak]).reduce((a, b) => (a.i <= b.i ? a : b));
  best = { i: levelBat(best.i), speed: peak.speed };
  const sorted = [...speeds].sort((a, b) => a.speed - b.speed);
  const mid = sorted[Math.floor(sorted.length / 2)].speed;
  const confidence: ScoreConfidence = peak.speed >= Math.max(mid * 1.4, 1) ? 'high' : 'medium';
  return finish({ frame: best.i, confidence }, 'speed-peak');

  // Fastest downswing before a drive's arrival. Speed trace only: wrist points at visibility 0.3 or more count, short
  // gaps are bridged, and the back wrist is used unless it is too thin, then the front wrist.
  function drivePeak(arrived: number): number | null {
    const trunkPx = medianTrunk(frames, w, h) || trunk;
    const track = (joint: number): (Point | null)[] => {
      const raw = frames.map((lm, i) => (!lm || quiet(i) || (lm[joint]?.visibility ?? 0) < 0.3 ? null : { x: lm[joint].x * w, y: lm[joint].y * h }));
      for (let i = 1; i < n - 1; i++) {
        if (raw[i]) continue;
        const a = i - 1;
        let b = i;
        while (b < n && !raw[b]) b++;
        if (b < n && raw[a] && (clock[b] ?? 0) - (clock[a] ?? 0) <= BRIDGE_SECONDS) {
          for (let k = a + 1; k < b; k++) {
            const u = ((clock[k] ?? 0) - (clock[a] ?? 0)) / Math.max((clock[b] ?? 0) - (clock[a] ?? 0), 1e-6);
            raw[k] = { x: raw[a]!.x + (raw[b]!.x - raw[a]!.x) * u, y: raw[a]!.y + (raw[b]!.y - raw[a]!.y) * u };
          }
        }
        i = b;
      }
      return raw;
    };
    const frontWristIdx = hand === 'right' ? L.lWrist : L.rWrist;
    drivePeakNote = 'neither wrist was readable between the backlift top and the arrival';
    for (const joint of [wrist, frontWristIdx]) {
      const pts = track(joint);
      const t0 = clock[arrived] ?? 0;
      // The lowest the hands get in the 0.6 s before arrival is the bottom of the downswing. The follow-through that
      // rises after it can go higher than the backlift, so the highest point overall is not the top.
      let bottom = -1;
      for (let i = lo; i <= arrived; i++) {
        const p = pts[i];
        if (!p || t0 - (clock[i] ?? 0) > 0.6) continue;
        if (bottom < 0 || p.y > (pts[bottom] as Point).y) bottom = i;
      }
      if (bottom < 0) continue;
      // The backlift top is the highest point in the 1.5 s before that bottom
      let top = -1;
      for (let i = lo; i < bottom; i++) {
        const p = pts[i];
        if (!p || (clock[bottom] ?? 0) - (clock[i] ?? 0) > 1.5) continue;
        if (top < 0 || p.y < (pts[top] as Point).y) top = i;
      }
      if (top < 0) { drivePeakNote = 'no backlift top before the bottom of the downswing'; continue; }
      const found: { i: number; speed: number }[] = [];
      for (let i = top + 1; i <= arrived; i++) {
        const a = pts[i - 1], b = pts[i];
        if (!a || !b || b.y <= a.y) continue; // downswing only
        const dt = Math.max(1 / 240, (clock[i] ?? 0) - (clock[i - 1] ?? 0));
        found.push({ i, speed: dist(a, b) / dt / Math.max(trunkPx, 1) });
      }
      if (found.length === 0) { drivePeakNote = 'no downward wrist movement between the top and the arrival'; continue; }
      const peak = found.reduce((a, b) => (b.speed > a.speed ? b : a));
      drivePeakNote = '';
      return found.filter((f) => f.i <= peak.i && f.speed >= peak.speed * 0.9).reduce((a, b) => (a.i <= b.i ? a : b)).i;
    }
    return null;
  }

  // A drive meets the ball as the hands first arrive at the front shoulder and check.
  function driveArrival(): number | null {
    const frontWrist = hand === 'right' ? L.lWrist : L.rWrist;
    const backWrist = hand === 'right' ? L.rWrist : L.lWrist;
    const frontShoulder = hand === 'right' ? L.lShoulder : L.rShoulder;
    const body = frames.map((lm) => playerSize(lm)).filter((value) => value > 0.05).sort((a, b) => a - b);
    const typical = body.length ? body[Math.floor(body.length / 2)] : 0;
    const frontSeen = (lm: Landmark[] | undefined) => !!lm
      && (lm[frontWrist]?.visibility ?? 0) >= 0.45
      && (lm[frontShoulder]?.visibility ?? 0) >= MIN_VISIBILITY
      && (typical <= 0 || playerSize(lm) >= typical * 0.75);
    let crossAt = -1;
    for (let i = lo; i <= hi; i++) {
      const lm = frames[i];
      if (!frontSeen(lm)) continue;
      if ((clock[i] ?? 0) - (clock[0] ?? 0) < 0.5) continue;
      if ((lm[frontWrist].y - lm[frontShoulder].y) * h < h * 0.03) { crossAt = i; break; }
    }
    if (crossAt < 0) return null;
    // In that short arrival the bat is nearest vertical. A frozen, half-missing pose is not quieter, it is wrong.
    let best = crossAt;
    let upright = Infinity;
    for (let i = crossAt; i <= hi && (clock[i] ?? 0) - (clock[crossAt] ?? 0) <= 0.2; i++) {
      const lm = frames[i];
      if (!lm || (lm[frontWrist]?.visibility ?? 0) < 0.45 || (lm[backWrist]?.visibility ?? 0) < 0.45) continue;
      if (typical > 0 && playerSize(lm) < typical * 0.75) continue;
      const ang = Math.abs((Math.atan2((lm[backWrist].x - lm[frontWrist].x) * w, (lm[backWrist].y - lm[frontWrist].y) * h) * 180) / Math.PI);
      const plane = Math.min(ang, 180 - ang);
      if (plane < upright) { upright = plane; best = i; }
    }
    return best;
  }

  function batPlane(i: number): number | null {
    const other = hand === 'right' ? L.lWrist : L.rWrist;
    const lm = frames[i];
    if (!lm) return null;
    if ((lm[wrist]?.visibility ?? 0) < 0.35 || (lm[other]?.visibility ?? 0) < 0.35) return null;
    const ang = Math.abs((Math.atan2((lm[wrist].x - lm[other].x) * w, (lm[wrist].y - lm[other].y) * h) * 180) / Math.PI);
    return Math.min(ang, 180 - ang);
  }

  // A pull meets the ball as the bat first levels and stays level. A level bat that
  // drops back to vertical was the backlift. One bad frame does not reset it.
  function levelBat(candidate: number): number {
    if (shot !== 'pull' && shot !== 'cut' && shot !== 'sweep') return candidate;
    // A small figure foreshortens the bat, so the same level shot reads lower.
    const hit = personPx < 180 ? 52 : 68;
    const support = personPx < 180 ? 48 : 60;
    const readings: { i: number; plane: number }[] = [];
    for (let i = 0; i <= candidate; i++) {
      const plane = batPlane(i);
      if (plane != null) readings.push({ i, plane });
    }
    for (let r = 0; r < readings.length; r++) {
      const here = readings[r];
      if (here.plane < hit) continue;
      const span = personPx < 180 ? 0.2 : 0.119;
      const near = readings.slice(r, r + 4).filter((item) => (clock[item.i] ?? 0) - (clock[here.i] ?? 0) <= span);
      const backed = near.filter((item) => item.plane >= support).length >= 2;
      if (!backed) continue;
      // A one-frame flick during the backlift is not the shot. This one is held.
      if ((clock[candidate] ?? 0) - (clock[here.i] ?? 0) > 0.13) return here.i;
    }
    return candidate;
  }

  // The hands ran up and never came down, so the last high is the follow-through.
  // A cross-bat shot arrives when the bat first levels.
  function arrivalFrame(fallback: number): number {
    const cross = shot === 'pull' || shot === 'cut' || shot === 'sweep';
    if (cross) {
      const other = hand === 'right' ? L.lWrist : L.rWrist;
      for (let i = lo; i <= fallback; i++) {
        const lm = frames[i];
        if (!lm) continue;
        if ((lm[wrist]?.visibility ?? 0) < MIN_VISIBILITY || (lm[other]?.visibility ?? 0) < MIN_VISIBILITY) continue;
        const ang = Math.abs((Math.atan2((lm[wrist].x - lm[other].x) * w, (lm[wrist].y - lm[other].y) * h) * 180) / Math.PI);
        const plane = Math.min(ang, 180 - ang);
        if (plane >= 70 && (clock[fallback] ?? 0) - (clock[i] ?? 0) > 0.12) return i;
      }
      return fallback;
    }
    return fallback;
  }
}

export function findContactFrame(frames: Landmark[][], hand: Hand, w: number, h: number, times?: number[]): number {
  return findContact(frames, hand, w, h, times).frame;
}

/** How far the head sits to the side of the front foot, in trunk lengths. Front-on only. */
export function headOverFrontFoot(lm: Landmark[], hand: Hand, w: number, h: number): number | null {
  return headOverFoot(lm, hand === 'right' ? L.lAnkle : L.rAnkle, w, h);
}

/** How far the head sits to the side of the back foot, in trunk lengths. */
export function headOverBackFoot(lm: Landmark[], hand: Hand, w: number, h: number): number | null {
  return headOverFoot(lm, hand === 'right' ? L.rAnkle : L.lAnkle, w, h);
}

function headOverFoot(lm: Landmark[], ankle: number, w: number, h: number): number | null {
  if (!visible(lm, L.nose, ankle) || !coreVisible(lm)) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const size = torsoOf(lm, w, h);
  return size ? Math.abs(px(L.nose).x - px(ankle).x) / size : null;
}

/**
 * Front-foot or back-foot stroke. Uses the shot when it is known, else weight and stride at contact.
 * Null when it cannot be told reliably.
 */
export function baseFootOf(lm: Landmark[], hand: Hand, w: number, h: number, shotType?: ShotType): 'front' | 'back' | null {
  if (shotType === 'pull' || shotType === 'cut') return 'back';
  if (shotType === 'drive' || shotType === 'defence' || shotType === 'sweep') return 'front';
  // A leave is a balanced stance, not a back-foot shot. The head stays over the stance.
  if (shotType === 'leave') return 'front';
  const weight = battingValue(lm, 'weightTransfer', hand, w, h);
  if (weight == null) return null;
  if (weight >= 0.58) return 'front';
  if (weight <= 0.42) return 'back';
  return null;
}

/**
 * How far the head sits behind the front leg, in trunk lengths. Forward of that leg counts as 0.
 * A knee that has lunged past the foot is not the marker: the head is behind only when it trails
 * both the knee and the ankle. Leaning toward the ball does not count.
 */
export function headBehindFrontKnee(lm: Landmark[], hand: Hand, w: number, h: number): number | null {
  const frontKnee = hand === 'right' ? L.lKnee : L.rKnee;
  const frontAnkle = hand === 'right' ? L.lAnkle : L.rAnkle;
  const backAnkle = hand === 'right' ? L.rAnkle : L.lAnkle;
  if (!visible(lm, L.nose, frontKnee) || !coreVisible(lm)) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const size = torsoOf(lm, w, h);
  if (!size) return null;
  let forward = { x: 1, y: 0 };
  if (visible(lm, frontAnkle, backAnkle)) {
    const step = { x: px(frontAnkle).x - px(backAnkle).x, y: px(frontAnkle).y - px(backAnkle).y };
    const length = Math.hypot(step.x, step.y);
    if (length > size * 0.2) forward = { x: step.x / length, y: step.y / length };
  }
  const aheadOf = (joint: number) => {
    const from = { x: px(L.nose).x - px(joint).x, y: px(L.nose).y - px(joint).y };
    return from.x * forward.x + from.y * forward.y;
  };
  let ahead = aheadOf(frontKnee);
  if (visible(lm, frontAnkle)) ahead = Math.max(ahead, aheadOf(frontAnkle));
  return Math.max(0, -ahead) / size;
}

/**
 * How far the head sits from the back knee, in trunk lengths. Side-on back-foot shots.
 * Falling behind the back foot and lunging onto the front foot both count.
 */
export function headOverBackKnee(lm: Landmark[], hand: Hand, w: number, h: number): number | null {
  const backKnee = hand === 'right' ? L.rKnee : L.lKnee;
  if (!visible(lm, L.nose, backKnee) || !coreVisible(lm)) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const size = torsoOf(lm, w, h);
  return size ? Math.abs(px(L.nose).x - px(backKnee).x) / size : null;
}

/**
 * How much the head moves relative to the hips, in trunk lengths.
 * A stride or a camera pan moves the whole body and does not count. Leaning the head forward,
 * which skilled batters do, is along the pitch and does not count either. What remains is the
 * head bobbing or swaying off the body.
 */
export function headWobble(frames: Landmark[][], w: number, h: number, minVisibility = MIN_VISIBILITY): number | null {
  const rows: { size: number; across: number; along: number; rise: number }[] = [];
  const seen = (lm: Landmark[], ...indices: number[]) => indices.every((i) => (lm[i]?.visibility ?? 0) >= minVisibility);
  for (const lm of frames) {
    if (!seen(lm, L.nose, L.lShoulder, L.rShoulder, L.lHip, L.rHip)) continue;
    const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
    const size = torsoOf(lm, w, h);
    if (!size) continue;
    const hips = mid(px(L.lHip), px(L.rHip));
    const offset = { x: (px(L.nose).x - hips.x) / size, y: (px(L.nose).y - hips.y) / size };
    const across = { x: px(L.rShoulder).x - px(L.lShoulder).x, y: px(L.rShoulder).y - px(L.lShoulder).y };
    const acrossLen = Math.hypot(across.x, across.y);
    rows.push({
      size,
      across: acrossLen,
      along: acrossLen > 1 ? (offset.x * across.x + offset.y * across.y) / acrossLen : offset.y,
      rise: offset.y,
    });
  }
  // One collapsed frame, or a shoulder line that folds in, is a bad pose. It is not the head moving.
  // The whole window uses one measure. Mixing a side-on rise with a front-on sway makes a still head look wild.
  const trunk = median(rows.map((row) => row.size));
  const shoulder = median(rows.map((row) => row.across));
  const kept = rows.filter((row) => row.size >= trunk * 0.7 && row.across >= shoulder * 0.6);
  const frontOn = shoulder >= trunk * 0.45;
  const samples = kept.map((row) => (frontOn ? row.along : row.rise));
  if (samples.length < 3) return null;
  const centre = mean(samples);
  return Math.sqrt(mean(samples.map((value) => (value - centre) ** 2)));
}

/**
 * How far the head slides along the trunk, as a fraction of trunk length.
 * A pull turns the body under the head, so movement against the hips is expected.
 * Movement along the trunk is the part that is actually unstable.
 */
export function headOnTrunk(frames: Landmark[][], w: number, h: number, minVisibility = MIN_VISIBILITY, clearerSide = false): number | null {
  const samples: number[] = [];
  const seen = (lm: Landmark[], ...indices: number[]) => indices.every((i) => (lm[i]?.visibility ?? 0) >= minVisibility);
  // With shoulders closed and one hip faint, one shoulder and one hip stand for the trunk line. The clearer of each
  // pair over the whole window is used on every frame, so the line does not jump between sides.
  const medVis = (joint: number) => median(frames.map((lm) => lm[joint]?.visibility ?? 0));
  const shoulder = medVis(L.lShoulder) >= medVis(L.rShoulder) ? L.lShoulder : L.rShoulder;
  const hip = medVis(L.lHip) >= medVis(L.rHip) ? L.lHip : L.rHip;
  for (const lm of frames) {
    const ok = clearerSide ? seen(lm, L.nose, shoulder, hip) : seen(lm, L.nose, L.lShoulder, L.rShoulder, L.lHip, L.rHip);
    if (!ok) continue;
    const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
    const hips = clearerSide ? px(hip) : mid(px(L.lHip), px(L.rHip));
    const shoulders = clearerSide ? px(shoulder) : mid(px(L.lShoulder), px(L.rShoulder));
    const trunk = { x: shoulders.x - hips.x, y: shoulders.y - hips.y };
    const length = Math.hypot(trunk.x, trunk.y);
    if (length < 1) continue;
    const nose = px(L.nose);
    samples.push(((nose.x - hips.x) * trunk.x + (nose.y - hips.y) * trunk.y) / (length * length));
  }
  if (samples.length < 3) return null;
  const centre = mean(samples);
  return Math.sqrt(mean(samples.map((value) => (value - centre) ** 2)));
}

/** Largest body nearest the middle, then the one closest to the person already being followed. */
export function choosePose(people: Landmark[][], previous: Landmark[] | null, w = 1, h = 1): Landmark[] | null {
  const bodies = people.filter((lm) => lm.some((point) => (point.visibility ?? 0) >= MIN_VISIBILITY));
  if (bodies.length === 0) return null;
  const score = (lm: Landmark[]) => {
    const size = playerSize(lm);
    const hips = coreVisible(lm) ? mid(
      { x: lm[L.lHip].x, y: lm[L.lHip].y },
      { x: lm[L.rHip].x, y: lm[L.rHip].y },
    ) : { x: 0.5, y: 0.5 };
    const central = 1 - Math.min(1, Math.hypot(hips.x - 0.5, hips.y - 0.5) * 1.4);
    let track = 1;
    if (previous && coreVisible(previous) && coreVisible(lm)) {
      const before = mid({ x: previous[L.lHip].x * w, y: previous[L.lHip].y * h }, { x: previous[L.rHip].x * w, y: previous[L.rHip].y * h });
      const now = mid({ x: lm[L.lHip].x * w, y: lm[L.lHip].y * h }, { x: lm[L.rHip].x * w, y: lm[L.rHip].y * h });
      const sizePx = torsoOf(lm, w, h) ?? 1;
      track = 1 / (1 + dist(before, now) / sizePx);
    }
    return size * (0.45 + central) * (0.5 + track);
  };
  return bodies.reduce((best, lm) => (score(lm) > score(best) ? lm : best));
}

/** One person across the clip. `crowded` is true when another person is in frame often enough to matter. */
export function lockPerson(frames: Landmark[][][]): { frames: Landmark[][]; crowded: boolean; index: number[]; which: number[] } {
  const chosen: Landmark[][] = [];
  const index: number[] = [];
  const which: number[] = [];
  let previous: Landmark[] | null = null;
  let crowdedFrames = 0;
  let seen = 0;
  frames.forEach((people, i) => {
    const visiblePeople = people.filter((lm) => playerSize(lm) > 0.05);
    if (visiblePeople.length > 0) seen++;
    if (visiblePeople.length > 1) crowdedFrames++;
    const pose = choosePose(people, previous);
    if (pose) {
      chosen.push(pose);
      index.push(i);
      which.push(Math.max(0, people.indexOf(pose)));
      previous = pose;
    }
  });
  return { frames: chosen, index, which, crowded: seen > 0 && crowdedFrames / seen >= 0.3 };
}

function shotTip(def: MetricDef, shotType?: ShotType): string {
  return (shotType && SHOT_TIPS[shotType]?.[def.key]) || def.tip;
}

function medianOrNull(values: number[]): number | null {
  const finite = values.filter((value) => Number.isFinite(value));
  return finite.length > 0 ? median(finite) : null;
}

// Averages each metric across the contact window, not the whole clip. Each measure uses only the
// joints it needs. Shot-type ranges and tips override the drive defaults.
export function analyse(frames: Landmark[][], mode: Mode, hand: Hand, w: number, h: number, shotType?: ShotType, view: View = 'side', times?: number[], lengths?: BoneLengths, panTimes?: number[], far?: FarBat): MetricResult[] | null {
  if (mode === 'bowling') return bowlingAnalysis(frames, hand, w, h, view, times, lengths)?.metrics ?? null;
  return scoreBatting(frames, hand, w, h, shotType, view, times, lengths, panTimes, far);
}

/** Joints a batting measure needs. Missing feet do not throw away an elbow reading. */
function battingNeeds(key: string, hand: Hand): number[] {
  const front = hand === 'right'
    ? { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist, knee: L.lKnee, ankle: L.lAnkle }
    : { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist, knee: L.rKnee, ankle: L.rAnkle };
  const back = hand === 'right'
    ? { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist }
    : { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist };
  switch (key) {
    case 'frontElbow': return [front.shoulder, front.elbow, front.wrist];
    case 'kneeFlex': return [L.lHip, L.lKnee, L.lAnkle, L.rHip, L.rKnee, L.rAnkle];
    case 'headOverKnee':
    case 'headOverFront': return [L.nose, front.knee];
    case 'shoulderLevel': return [L.lShoulder, L.rShoulder];
    case 'headStability': return [L.nose, L.lHip, L.rHip];
    case 'batSwingPlane': return [L.lWrist, L.rWrist];
    case 'backElbow': return [back.shoulder, back.elbow, back.wrist];
    case 'balance': return [L.lHip, L.rHip, L.lAnkle, L.rAnkle];
    case 'headLevel': return [2, 5];
    case 'eyesOnBall': return [0, 2, 5];
    default: return [L.lShoulder, L.rShoulder, L.lHip, L.rHip];
  }
}

function battingValue(lm: Landmark[], key: string, hand: Hand, w: number, h: number): number | null {
  if (key === 'headOverKnee') return headBehindFrontKnee(lm, hand, w, h);
  if (key === 'headOverFront') return headOverFrontFoot(lm, hand, w, h);
  if (key === 'weightTransfer') {
    if (!visible(lm, L.lHip, L.rHip, L.lAnkle, L.rAnkle)) return null;
    const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
    const size = torsoOf(lm, w, h);
    const frontAnkle = hand === 'right' ? L.lAnkle : L.rAnkle;
    const backAnkle = hand === 'right' ? L.rAnkle : L.lAnkle;
    const span = Math.abs(px(frontAnkle).x - px(backAnkle).x);
    // From the side the feet often overlap. A stride that narrow is not a readable weight shift,
    // so it is treated as a balanced base rather than as a guess.
    if (!size || span < size * 0.35) return 0.5;
    const hipMid = mid(px(L.lHip), px(L.rHip));
    return Math.min(1, Math.max(0, Math.abs(hipMid.x - px(backAnkle).x) / span));
  }
  if (key === 'batSwingPlane' && visible(lm, L.lWrist, L.rWrist)) {
    const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
    const size = torsoOf(lm, w, h);
    // The hands sit together on the handle. A gap of a trunk or more is a lost hand, not the bat.
    if (size && dist(px(L.lWrist), px(L.rWrist)) > size * 0.9) return null;
  }
  const sample = frameMetrics(lm, 'batting', hand, w, h);
  // frameMetrics still wants a full body. Read the one angle when only its joints are there.
  if (sample && Object.prototype.hasOwnProperty.call(sample.values, key) && sample.values[key] != null) return sample.values[key];
  if (!visible(lm, ...battingNeeds(key, hand).filter((i) => i !== L.nose))) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const front = hand === 'right'
    ? { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist }
    : { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist };
  const back = hand === 'right'
    ? { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist }
    : { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist };
  if (key === 'frontElbow' && visible(lm, front.shoulder, front.elbow, front.wrist)) return angleAt(px(front.shoulder), px(front.elbow), px(front.wrist));
  if (key === 'backElbow' && visible(lm, back.shoulder, back.elbow, back.wrist)) return angleAt(px(back.shoulder), px(back.elbow), px(back.wrist));
  if (key === 'shoulderLevel' && visible(lm, L.lShoulder, L.rShoulder)) return tilt(px(L.lShoulder), px(L.rShoulder));
  if (key === 'headLevel' && visible(lm, 2, 5)) return tilt(px(2), px(5));
  if (key === 'kneeFlex' && visible(lm, L.lHip, L.lKnee, L.lAnkle, L.rHip, L.rKnee, L.rAnkle)) {
    return mean([angleAt(px(L.lHip), px(L.lKnee), px(L.lAnkle)), angleAt(px(L.rHip), px(L.rKnee), px(L.rAnkle))]);
  }
  if (key === 'batSwingPlane' && visible(lm, L.lWrist, L.rWrist)) {
    const size = torsoOf(lm, w, h);
    const sep = dist(px(L.lWrist), px(L.rWrist));
    // The hands sit together on the handle. A gap of a trunk or more is a lost hand, not the bat.
    if (size && sep > size * 0.9) return null;
    const line = Math.abs((Math.atan2(px(L.rWrist).x - px(L.lWrist).x, px(L.rWrist).y - px(L.lWrist).y) * 180) / Math.PI);
    return Math.min(line, 180 - line);
  }
  if (key === 'balance' && visible(lm, L.lHip, L.rHip, L.lAnkle, L.rAnkle)) {
    const hips = mid(px(L.lHip), px(L.rHip));
    const feet = mid(px(L.lAnkle), px(L.rAnkle));
    const size = torsoOf(lm, w, h);
    return size ? Math.abs(hips.x - feet.x) / size : null;
  }
  return null;
}

function handsHeight(lm: Landmark[] | undefined): number | null {
  if (!lm) return null;
  const ys = [L.lWrist, L.rWrist].map((i) => lm[i]).filter((p) => p && (p.visibility ?? 0) >= 0.5).map((p) => p.y);
  return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : null;
}

/** Top of the backlift: the highest the hands get before contact. */
export function backliftIndex(frames: Landmark[][], contact: number): number {
  let lift = 0;
  let best = Number.POSITIVE_INFINITY;
  for (let i = 0; i <= contact; i++) {
    const y = handsHeight(frames[i]);
    if (y === null) continue;
    if (y < best) { best = y; lift = i; }
  }
  return lift;
}

/** How much balance is lost on one frame. A controlled step that stays over the feet scores near 0. */
export function balanceLoss(lm: Landmark[], prev: Landmark[] | undefined, w: number, h: number): number | null {
  if (!visible(lm, L.lHip, L.rHip, L.lAnkle, L.rAnkle, L.nose)) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const size = torsoOf(lm, w, h);
  if (!size) return null;
  const hips = mid(px(L.lHip), px(L.rHip));
  const left = px(L.lAnkle), right = px(L.rAnkle);
  const lo = Math.min(left.x, right.x), hi = Math.max(left.x, right.x);
  const outside = hips.x < lo ? (lo - hips.x) / size : hips.x > hi ? (hips.x - hi) / size : 0;
  const headAway = Math.abs(px(L.nose).x - hips.x) / size;
  let slip = 0;
  if (prev && visible(prev, L.lAnkle, L.rAnkle)) {
    const pp = (i: number): Point => ({ x: prev[i].x * w, y: prev[i].y * h });
    const slide = Math.max(Math.abs(left.x - pp(L.lAnkle).x), Math.abs(right.x - pp(L.rAnkle).x)) / size;
    const lift = Math.max(pp(L.lAnkle).y - left.y, pp(L.rAnkle).y - right.y) / size;
    // A step that stays in control is allowed. A sudden slide or a foot lifting to catch a fall is not.
    if (outside > 0.12 || headAway > 0.35) slip = Math.max(slide > 0.18 ? slide : 0, lift > 0.12 ? lift : 0);
  }
  return Math.max(outside, Math.max(0, headAway - 0.25), slip);
}

/** Wrists closer than this many pixels cannot give a bat line: a fraction of a pixel of jitter swings the angle by degrees */
export const MIN_WRIST_GAP_PX = 10;

/**
 * Where the hands sit within MIN_WRIST_GAP_PX the wrist line is not trusted. This gives the wrist gap in pixels
 * (median over the window's frames with both wrists seen) and, for a close pair, the bat angle from the clearer
 * forearm (elbow to wrist). The wrist line stays the primary reading; this only supplies the fallback.
 */
export function wristGapAndForearm(frames: Landmark[][], w: number, h: number): { gapPx: number | null; forearm: number | null } {
  const px = (lm: Landmark[], i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const both = frames.filter((lm) => visible(lm, L.lWrist, L.rWrist));
  if (both.length === 0) return { gapPx: null, forearm: null };
  const gapPx = median(both.map((lm) => dist(px(lm, L.lWrist), px(lm, L.rWrist))));
  const sides = [{ elbow: L.lElbow, wrist: L.lWrist }, { elbow: L.rElbow, wrist: L.rWrist }];
  const clarity = (s: { elbow: number; wrist: number }) => median(frames.map((lm) => Math.min(lm[s.elbow]?.visibility ?? 0, lm[s.wrist]?.visibility ?? 0)));
  const best = [...sides].sort((a, b) => clarity(b) - clarity(a))[0];
  const angles = frames
    .filter((lm) => visible(lm, best.elbow, best.wrist) && dist(px(lm, best.elbow), px(lm, best.wrist)) >= MIN_WRIST_GAP_PX)
    .map((lm) => {
      const a = px(lm, best.elbow), b = px(lm, best.wrist);
      const line = Math.abs((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI);
      return Math.min(line, 180 - line);
    });
  return { gapPx, forearm: angles.length >= 2 ? median(angles) : null };
}

/** Set on a far clip: the bat angle is read from the picture (null while it has not been read), never from the wrists */
export type FarBat = { bat?: BatRead | null; contactTime?: number; ball?: Point | null; stanceFrom?: number | null; liftAt?: number | null };

function scoreBatting(framesIn: Landmark[][], hand: Hand, w: number, h: number, shotType: ShotType | undefined, view: View, times?: number[], lengths?: BoneLengths, panTimes?: number[], far?: FarBat): MetricResult[] | null {
  const repaired = repairBoneLengths(framesIn, w, h, lengths);
  const frames = prepareFrames(repaired);
  if (frames.length < 4) return null;
  // Contact is read on the raw wrists. Smoothing a one-frame bat angle hides the hit on a mirrored clip.
  const contactPick = findContact(framesIn, hand, w, h, times, shotType, panTimes, view, far !== undefined);
  const clock = times && times.length === frames.length ? times : frames.map((_, i) => i / 30);
  // Ball on bat wins over the swing estimate when that time was measured.
  let contact = contactPick.frame;
  if (far?.contactTime != null && Number.isFinite(far.contactTime)) {
    let best = 0;
    for (let i = 1; i < clock.length; i++) if (Math.abs((clock[i] ?? 0) - far.contactTime) < Math.abs((clock[best] ?? 0) - far.contactTime)) best = i;
    contact = best;
  }
  const at = far?.contactTime != null && Number.isFinite(far.contactTime) ? far.contactTime : (clock[contact] ?? 0);
  const window = frames.filter((_, i) => Math.abs((clock[i] ?? 0) - at) <= 0.1);
  const scored = window.length > 0 ? window : [frames[contact]];
  const lift = backliftIndex(frames, contact);
  const downswing = frames.slice(lift, contact + 1);
  const balanceStart = clock.findIndex((t) => (t ?? 0) >= at - 0.4);
  const balanceEnd = clock.findIndex((t, i) => i >= contact && (t ?? 0) >= at + 0.3);
  const balanceFrom = balanceStart < 0 ? 0 : balanceStart;
  const balanceWindow = frames.slice(balanceFrom, (balanceEnd < 0 ? frames.length - 1 : balanceEnd) + 1);
  const base = baseFootOf(framesIn[contact] ?? frames[contact], hand, w, h, shotType);
  const defs = METRICS_BY_VIEW[view][ 'batting' ].filter((def) => !NOT_SCORED.includes(def.key) && !(shotType && (SHOT_SKIPS[shotType] ?? []).includes(def.key)));
  const overrides = shotType ? (SHOT_OVERRIDES[shotType] ?? {}) : {};
  const metrics: MetricResult[] = [];
  const fixedKeys = new Set<string>();
  for (const def of defs) {
    let value: number | null;
    if (def.key === 'headStability') {
      value = shotType === 'pull' ? headOnTrunk(scored, w, h) : headWobble(scored, w, h);
      if (value === null) {
        // The key frame can land where the nose or a hip is not clear. Read the clearest frames in a wider window
        // around it, then with a looser gate (and, in front view with shoulders closed, the clearer side of each
        // pair) before giving up.
        const wide = frames.filter((_, i) => Math.abs((clock[i] ?? 0) - at) <= 0.35);
        value = shotType === 'pull'
          ? headOnTrunk(wide, w, h) ?? headOnTrunk(wide, w, h, 0.3) ?? (view === 'front' ? headOnTrunk(wide, w, h, 0.3, true) : null)
          : headWobble(wide, w, h) ?? headWobble(wide, w, h, 0.3);
      }
      if (value === null) {
        // Never a silent drop: show it as set aside, with the reason
        const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
        metrics.push({ ...def, tip: CLEAR_IMAGE, ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'hidden' });
        continue;
      }
    }
    else if (def.key === 'headLevel') {
      // Eyes level is judged in the stance, never at contact. A head looking down at the ball at contact is not a fault.
      const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
      if (far?.stanceFrom == null || !Number.isFinite(far.stanceFrom)) {
        metrics.push({ ...def, tip: 'not enough to judge', ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'hidden', readFrom: 'Stance' });
        continue;
      }
      const stance = stanceFrames(frames, w, h, { times: clock, contactTime: at, stanceFrom: far?.stanceFrom, liftAt: far?.liftAt }, far !== undefined);
      const head = headLine(stance.length ? stance : frames.slice(0, Math.max(1, contact)), w, h, view, medianTrunk(frames, w, h));
      lastEyeTrace = head.trace;
      if (head.line === 'none') {
        // Too far to read: shown as a set-aside measure, never as a score
        if (head.trace.sepPx > 0 || head.trace.earSepPx != null) {
          const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
          metrics.push({ ...def, tip: CLEAR_IMAGE, ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'far', readFrom: 'Stance' });
        }
        continue;
      }
      value = head.value;
    } else if (def.key === 'eyesOnBall') {
      const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
      const ballPx = far?.ball ? { x: far.ball.x * w, y: far.ball.y * h } : null;
      if (!ballPx) {
        metrics.push({ ...def, tip: 'not enough to judge', ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'far', readFrom: 'Contact' });
        continue;
      }
      const point = ballPx;
      const gaze = eyesOnBall(framesIn[contact] ?? frames[contact], point, w, h);
      if (gaze === null) {
        metrics.push({ ...def, tip: CLEAR_IMAGE, ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'hidden', readFrom: 'Contact' });
        continue;
      }
      value = gaze;
    } else if (def.key === 'shoulderLevel' && far && 'bat' in far) {
      // Not shown on far clips until it has been checked against hand-marked frames
      const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
      metrics.push({ ...def, tip: CLEAR_IMAGE, ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'far' });
      continue;
    } else if (def.key === 'batSwingPlane' && far && 'bat' in far) {
      // Read from the bat in the picture, like a protractor. Never from the wrists or the forearm.
      const read = far.bat;
      lastBatTrace = { line: read?.source ?? 'none', sepPx: 0, frames: read?.frames ?? 0, value: read?.value ?? null, lengthPx: read?.lengthPx ?? 0, why: read?.why ?? ['the bat was not read'] };
      const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
      if (!read || read.value === null) {
        metrics.push({ ...def, tip: CLEAR_IMAGE, ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'bat' });
        continue;
      }
      fixedKeys.add(def.key);
      metrics.push({
        ...def, tip: shotTip(def, shotType), ideal: ideal0, value: read.value, score: scoreFor(read.value, ideal0, def.tolerance, def.best), confidence: 'medium',
        readFrom: 'Downswing to contact',
        ...(read.handle && read.toe ? { bat: { handle: read.handle, toe: read.toe } } : {}),
      });
      continue;
    } else if (def.key === 'batSwingPlane') {
      // Downswing only: top of the backlift through contact. Frames after contact are left out.
      const wristValue = medianOrNull(downswing.map((lm) => battingValue(lm, def.key, hand, w, h)).filter((v): v is number => v !== null));
      const close = wristGapAndForearm(downswing, w, h);
      if (close.gapPx !== null && close.gapPx < MIN_WRIST_GAP_PX) {
        value = close.forearm;
        lastBatTrace = { line: value === null ? 'none' : 'forearm', sepPx: Math.round(close.gapPx * 10) / 10, frames: scored.length, value: value === null ? null : Math.round(value * 100) / 100 };
        if (value === null) {
          // Hands too close to give a line and no readable forearm: set aside, like eyes level at a distance
          const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
          metrics.push({ ...def, tip: CLEAR_IMAGE, ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'far' });
          continue;
        }
      } else {
        value = wristValue;
        lastBatTrace = { line: wristValue === null ? 'none' : 'wrists', sepPx: close.gapPx === null ? 0 : Math.round(close.gapPx * 10) / 10, frames: scored.length, value: wristValue === null ? null : Math.round(wristValue * 100) / 100 };
      }
    } else if (def.key === 'headOverFront' || def.key === 'headOverKnee') {
      const ideal0: [number, number] = (overrides[def.key] ?? def.ideal);
      if (!base) {
        metrics.push({ ...def, label: 'Head over the base foot', tip: 'Could not tell reliably whether this was a front-foot or back-foot shot, so head position was not scored.', ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'hidden', readFrom: 'Contact' });
        continue;
      }
      const contactLm = frames[contact];
      value = def.key === 'headOverFront'
        ? (base === 'back' ? headOverBackFoot(contactLm, hand, w, h) : headOverFrontFoot(contactLm, hand, w, h))
        : (base === 'back' ? headOverBackKnee(contactLm, hand, w, h) : battingValue(contactLm, 'headOverKnee', hand, w, h));
      if (value === null) {
        metrics.push({ ...def, label: base === 'back' ? 'Head over the back foot' : def.label, tip: 'not enough to judge', ideal: ideal0, value: 0, score: 0, confidence: 'low', excused: true, clearReason: 'hidden', readFrom: 'Contact' });
        continue;
      }
      const label = base === 'back' ? 'Head over the back foot' : def.label;
      const tip = base === 'back'
        ? 'On a back-foot shot, get your head over the back foot and in line with the ball.'
        : shotTip(def, shotType);
      metrics.push({ ...def, label, tip, ideal: ideal0, value, score: scoreFor(value, ideal0, def.tolerance, def.best), readFrom: 'Contact' });
      continue;
    } else if (def.key === 'balance') {
      let worst = -1;
      let worstAt = contact;
      for (let i = 0; i < balanceWindow.length; i++) {
        const frameIndex = balanceFrom + i;
        const loss = balanceLoss(balanceWindow[i], i > 0 ? balanceWindow[i - 1] : undefined, w, h);
        if (loss == null) continue;
        if (loss > worst) { worst = loss; worstAt = frameIndex; }
      }
      if (worst < 0) continue;
      value = worst;
      const ideal: [number, number] = overrides[def.key] ?? def.ideal;
      metrics.push({ ...def, tip: shotTip(def, shotType), ideal, value, score: scoreFor(value, ideal, def.tolerance, def.best), readFrom: 'Before, during and just after contact', worstFrame: worstAt, worstTime: clock[worstAt] });
      continue;
    } else value = medianOrNull(scored.map((lm) => battingValue(lm, def.key, hand, w, h)).filter((v): v is number => v !== null));
    if (value === null) continue;
    const ideal: [number, number] = overrides[def.key] ?? def.ideal;
    const readFrom = def.key === 'headLevel' ? 'Stance' : def.key === 'eyesOnBall' ? 'Contact' : def.key === 'batSwingPlane' ? 'Downswing to contact' : 'Contact window';
    metrics.push({ ...def, tip: shotTip(def, shotType), ideal, value, score: scoreFor(value, ideal, def.tolerance, def.best), readFrom });
  }
  // Measures already set aside keep their reason; the rest are judged on how well they were seen
  const aside = [...metrics.filter((m) => m.excused && m.clearReason), ...metrics.filter((m) => fixedKeys.has(m.key))];
  const checked = [...annotateConfidence(metrics.filter((m) => !(m.excused && m.clearReason) && !fixedKeys.has(m.key)), scored, w, h, hand, view), ...aside];
  checked.sort((a, b) => metrics.findIndex((m) => m.key === a.key) - metrics.findIndex((m) => m.key === b.key));
  return checked.length >= 2 ? checked : null;
}

// Highlight score for one segment: technique score scaled by the share of frames with a clearly visible pose,
// so a strong but mostly occluded clip ranks below a clean, fully visible one.
export function segmentScore(
  frames: Landmark[][], totalFrames: number, mode: Mode, hand: Hand, w: number, h: number, shotType?: ShotType, view: View = 'side',
) {
  if (totalFrames === 0) return 0;
  const metrics = analyse(frames, mode, hand, w, h, shotType, view);
  if (!metrics) return 0;
  const usable = frames.filter(coreVisible).length;
  return Math.round(overallScore(metrics) * Math.min(1, usable / totalFrames));
}

/* ── Shared helpers ────────────────────────────────────────────────────────── */

const visible = (lm: Landmark[], ...indices: number[]) => indices.every((i) => (lm[i]?.visibility ?? 0) >= MIN_VISIBILITY);

/** Shoulders and hips can be seen: enough to say a body is in the picture */
export function coreVisible(lm: Landmark[]) {
  return visible(lm, L.lShoulder, L.rShoulder, L.lHip, L.rHip);
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}


function medianTrunk(frames: Landmark[][], w: number, h: number): number {
  const t = frames.map((lm) => trunkByPosition(lm, w, h)).filter((v): v is number => v != null);
  return t.length ? median(t) : 0;
}

/** Below this the eye line is a few pixels long and its tilt is noise */
export const MIN_EYE_PX = 8;
export const MIN_EYE_TRUNKS = 0.08;

export type EyeTrace = { sepPx: number; sepTrunks: number; line: 'eyes' | 'ears' | 'none'; earSepPx: number | null; decision: string };
export type BatTrace = { line: 'wrists' | 'forearm' | 'handAnchor' | 'none'; sepPx: number; frames: number; value: number | null; lengthPx?: number; why?: string[] };
export let lastBatTrace: BatTrace | null = null;
export let lastEyeTrace: EyeTrace | null = null;

/**
 * Which head line can be read: the eyes if they are far enough apart in the source picture, else the ears if they
 * are, else none. A tilt from a line that short is noise (34 degrees on a straight drive), so it is set aside.
 */
function headLine(window: Landmark[][], w: number, h: number, view: View, clipTrunk: number): { line: 'eyes' | 'ears' | 'none'; value: number | null; trace: EyeTrace } {
  const sep = (lm: Landmark[], a: number, b: number) => Math.hypot((lm[a].x - lm[b].x) * w, (lm[a].y - lm[b].y) * h);
  const seen = (lm: Landmark[], a: number, b: number) => (lm[a]?.visibility ?? 0) >= 0.3 && (lm[b]?.visibility ?? 0) >= 0.3;
  const eyes = window.filter((lm) => seen(lm, 2, 5));
  // Side view only: both ears clearly seen. From the front, with the shoulders closed, the ears overlap and say nothing.
  const ears = view === 'side' ? window.filter((lm) => (lm[7]?.visibility ?? 0) >= MIN_VISIBILITY && (lm[8]?.visibility ?? 0) >= MIN_VISIBILITY) : [];
  const trunks = window.map((lm) => trunkByPosition(lm, w, h)).filter((v): v is number => v != null);
  const trunk = trunks.length ? median(trunks) : clipTrunk;
  const eyePx = eyes.length ? median(eyes.map((lm) => sep(lm, 2, 5))) : 0;
  const earPx = ears.length ? median(ears.map((lm) => sep(lm, 7, 8))) : 0;
  const passes = (px: number) => px >= MIN_EYE_PX && (trunk <= 0 || px / trunk >= MIN_EYE_TRUNKS);
  const base = { sepPx: eyePx, sepTrunks: trunk > 0 ? eyePx / trunk : 0, earSepPx: ears.length ? earPx : null };
  if (eyes.length && passes(eyePx)) {
    const value = medianOrNull(eyes.map((lm) => tilt({ x: lm[2].x * w, y: lm[2].y * h }, { x: lm[5].x * w, y: lm[5].y * h })));
    return { line: 'eyes', value, trace: { ...base, line: 'eyes', decision: 'scored on the eyes' } };
  }
  if (ears.length && passes(earPx)) {
    const value = medianOrNull(ears.map((lm) => tilt({ x: lm[7].x * w, y: lm[7].y * h }, { x: lm[8].x * w, y: lm[8].y * h })));
    return { line: 'ears', value, trace: { ...base, line: 'ears', decision: 'eyes too close together, scored on the ear line (side view)' } };
  }
  return { line: 'none', value: null, trace: { ...base, line: 'none', decision: 'set aside: too far to read the eyes' } };
}

/** Contact point for the eyes-on-the-ball check: the bat toe when it was read, else the hands.
 * On a leave the bat is lifted out of the way, so the ball is taken as passing the pad. */
function contactPoint(lm: Landmark[] | undefined, far: FarBat | undefined, w: number, h: number): Point | null {
  if (far?.bat?.toe) return { x: far.bat.toe.x * w, y: far.bat.toe.y * h };
  if (!lm) return null;
  const wrists = [L.lWrist, L.rWrist].map((i) => lm[i]).filter((p) => p && (p.visibility ?? 0) >= MIN_VISIBILITY);
  if (!wrists.length) return null;
  const hands = { x: wrists.reduce((s, p) => s + p.x, 0) / wrists.length * w, y: wrists.reduce((s, p) => s + p.y, 0) / wrists.length * h };
  const nose = lm[0];
  if (nose && (nose.visibility ?? 0) >= 0.3 && hands.y < nose.y * h) {
    const knees = [L.lKnee, L.rKnee].map((i) => lm[i]).filter((p) => p && (p.visibility ?? 0) >= MIN_VISIBILITY);
    const padY = knees.length ? knees.reduce((s, p) => s + p.y, 0) / knees.length * h : hands.y + (torsoOf(lm, w, h) ?? h * 0.2);
    return { x: nose.x * w, y: padY };
  }
  return hands;
}

/**
 * How far the face is from looking down at the ball, in degrees. Looking down toward the ball is the intended
 * position, so a downward tilt is not a fault. Head over the hands is scored separately. Null when the eyes,
 * nose or contact point cannot be read.
 */
export function eyesOnBall(lm: Landmark[] | undefined, contact: Point | null, w: number, h: number): number | null {
  if (!lm || !contact) return null;
  if ((lm[0]?.visibility ?? 0) < 0.3 || (lm[2]?.visibility ?? 0) < 0.3 || (lm[5]?.visibility ?? 0) < 0.3) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const eyes = mid(px(2), px(5));
  const nose = px(0);
  const size = torsoOf(lm, w, h);
  if (!size) return null;
  const face = { x: nose.x - eyes.x, y: nose.y - eyes.y };
  // 0° is looking straight down the pitch at the ball. Eye-line tilt is not used.
  const downAngle = Math.abs((Math.atan2(face.x, face.y) * 180) / Math.PI);
  const lookingDown = nose.y + size * 0.02 >= eyes.y;
  const toward = contact.y + size * 0.05 >= nose.y;
  if (lookingDown && toward) return Math.min(90, downAngle);
  // A level head over the ball is not a zero. Looking away from the contact line still counts.
  const over = Math.abs(nose.x - contact.x) / size;
  return over * 40 + 25;
}

/** How far a line is from level, 0 to 90 degrees, whichever way it runs */
function tilt(a: Point, b: Point) {
  const degrees = Math.abs((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI) % 180;
  return Math.min(degrees, 180 - degrees);
}

/** How far the line from bottom to top leans from straight up, 0 to 180 degrees */
function lean(top: Point, bottom: Point) {
  return Math.abs((Math.atan2(top.x - bottom.x, bottom.y - top.y) * 180) / Math.PI);
}

// Eyes, for judging whether the head is level
const EYES = { left: 2, right: 5 };

function sides(hand: Hand, wrongFooted = false) {
  // A right-armer bowls with the right arm and normally lands on the left (front) leg
  const arm = hand === 'right'
    ? { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist }
    : { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist };
  const frontArm = hand === 'right'
    ? { frontShoulder: L.lShoulder, frontElbow: L.lElbow }
    : { frontShoulder: L.rShoulder, frontElbow: L.rElbow };
  const leftLeg = { hip: L.lHip, knee: L.lKnee, ankle: L.lAnkle };
  const rightLeg = { hip: L.rHip, knee: L.rKnee, ankle: L.rAnkle };
  const leftLands = (hand === 'right') !== wrongFooted;
  return { ...arm, ...frontArm, ...(leftLands ? leftLeg : rightLeg), backAnkle: leftLands ? L.rAnkle : L.lAnkle };
}

/* ── Unique actions ────────────────────────────────────────────────────────── */

export type UniqueKey = 'round-arm' | 'bent-front-knee' | 'wrong-footed' | 'big-side-bend';

/**
 * Actions that differ from the textbook by style rather than by mistake. When one is seen it is
 * named, and the measure it affects is shown but left out of the overall score, so the player
 * is judged as their own kind of bowler. `excused: false` is for a trait that is distinctive
 * but carries an injury risk, which should not be waved through.
 */
export const UNIQUE_ACTIONS: Record<UniqueKey, { title: string; detail: string; metric: string | null; excused: boolean }> = {
  'round-arm': {
    title: 'Round-arm or slinging action',
    detail: 'The bowling arm comes through well below vertical. That is a recognised style, not a fault in itself: it gives a low, skidding trajectory. From front-on, arm height is shown but not counted in the overall score.',
    metric: 'armHeight',
    excused: true,
  },
  'bent-front-knee': {
    title: 'Bowls on a bent front knee',
    detail: 'The front leg stays flexed through release instead of bracing. Plenty of effective bowlers do this. Front knee brace is shown but not counted in the overall score.',
    metric: 'frontKnee',
    excused: true,
  },
  'wrong-footed': {
    title: 'Bowls off the wrong foot',
    detail: 'The ball is released off the same foot as the bowling arm. It is unusual but legal, and can be hard for batters to pick. The landing leg has been measured as the front leg.',
    metric: null,
    excused: true,
  },
  'big-side-bend': {
    title: 'Very large side bend at release',
    detail: 'The trunk bends a long way sideways at release. It is distinctive, but a large side bend is linked with lower back injury in fast bowlers, so it still counts in the score and is worth a coach looking at.',
    metric: 'sideBend',
    excused: false,
  },
};

/** Overall score: the mean of the measures, leaving out any excused as part of a unique action */
export function overallScore(metrics: MetricResult[]) {
  const counted = metrics.filter((m) => !m.excused);
  const pool = counted.length > 0 ? counted : metrics;
  return Math.round(mean(pool.map((m) => m.score)));
}

/** Fewer clear measures than this and no overall score is shown: a mean of one or two readings is not a score */
export const MIN_CLEAR_METRICS = 3;

/** Measures that were actually read: not set aside as part of a unique action and not low confidence */
export function clearMetricCount(metrics: MetricResult[]): number {
  return metrics.filter((m) => !m.excused && m.confidence !== 'low').length;
}

/**
 * Enough clear measures for an overall score. A measure set aside as "far" (eyes too small to read) is a filming
 * distance limit, not a failed reading: it does not count as applicable. Needs min(3, applicable) clear, and at least 2.
 */
export function hasEnoughClear(metrics: MetricResult[]): boolean {
  // A far measure, or a head stability set aside as hidden, is a filming limit and does not count as applicable
  const applicable = metrics.filter((m) => m.clearReason !== 'far' && m.clearReason !== 'bat' && !(m.key === 'headStability' && (m.clearReason === 'hidden' || m.clearReason === 'track'))).length;
  return clearMetricCount(metrics) >= Math.max(2, Math.min(MIN_CLEAR_METRICS, applicable));
}

/**
 * Whether the overall number is replaced with a retake. Too few clear measures hides it only on a far-distance
 * read. A normal clip keeps the earlier rule: low confidence, or a retake plan, and nothing else.
 */
export function hideOverallScore(confidence: ScoreConfidence, withhold: boolean, farClip: boolean, metrics: MetricResult[]): boolean {
  return confidence === 'low' || withhold || (farClip && !hasEnoughClear(metrics));
}

/** The measure with the most room to improve. Excused unique-action measures are left out. */
export function weakestMeasure(metrics: MetricResult[]): MetricResult | null {
  const counted = metrics.filter((m) => !m.excused);
  if (counted.length === 0) return null;
  return counted.reduce((worst, metric) => (metric.score < worst.score ? metric : worst));
}

/** One thing to practise for the weakest measure. The wording comes from the coaching rule, not from a model. */
export function drillFor(metric: MetricResult): string {
  const focus = metric.label.toLowerCase();
  return `Film yourself again and look only at your ${focus}. Do it slowly five times: ${metric.tip}`;
}

const FULL_BODY = [L.nose, L.lShoulder, L.rShoulder, L.lHip, L.rHip, L.lAnkle, L.rAnkle];

/** True when the head and both feet are in the picture, so the player has stepped back far enough. */
export function wholeBodyVisible(lm: Landmark[] | undefined): boolean {
  if (!lm) return false;
  const seen = (i: number) => (lm[i]?.visibility ?? 0) >= MIN_VISIBILITY;
  if (!FULL_BODY.every(seen)) return false;
  const head = lm[L.nose].y ?? 1;
  const feet = Math.max(lm[L.lAnkle].y ?? 0, lm[L.rAnkle].y ?? 0);
  return head > 0.02 && feet < 0.98;
}

/** Left and right of the same joint. With the shoulders closed the far one is hidden, which says nothing about the pose. */
const JOINT_PAIRS: [number, number][] = [
  [L.lShoulder, L.rShoulder], [L.lElbow, L.rElbow], [L.lWrist, L.rWrist], [L.lHip, L.rHip], [L.lKnee, L.rKnee], [L.lAnkle, L.rAnkle],
];

/** Shoulder width as a share of trunk length, from the joint positions alone (visibility is not asked: the far shoulder is faint when closed) */
function shoulderShare(lm: Landmark[], w: number, h: number): number | null {
  const a = lm[L.lShoulder], b = lm[L.rShoulder], c = lm[L.lHip], d = lm[L.rHip];
  if (!a || !b || !c || !d) return null;
  const mx = ((a.x + b.x) / 2 - (c.x + d.x) / 2) * w;
  const my = ((a.y + b.y) / 2 - (c.y + d.y) / 2) * h;
  const trunk = Math.hypot(mx, my);
  return trunk > 1 ? Math.hypot((a.x - b.x) * w, (a.y - b.y) * h) / trunk : null;
}

/** Shoulders closed: the batter's turn has put them in line with the camera. Not the camera angle. */
export const CLOSED_SHOULDER_SHARE = 0.3;

/**
 * Visibility of one joint in one frame. In a front view with the shoulders closed, the clearer side of each
 * left/right pair stands for both, because the far side is hidden by the body, not lost.
 */
function jointVisibility(lm: Landmark[], joint: number, view: View | undefined, closed: boolean): number {
  const own = lm[joint]?.visibility ?? 0;
  if (view !== 'front' || !closed) return own;
  const pair = JOINT_PAIRS.find(([l, r]) => l === joint || r === joint);
  return pair ? Math.max(lm[pair[0]]?.visibility ?? 0, lm[pair[1]]?.visibility ?? 0) : own;
}

function isClosed(lm: Landmark[], w: number, h: number): boolean {
  const share = shoulderShare(lm, w, h);
  return share !== null && share < CLOSED_SHOULDER_SHARE;
}

/**
 * One number's confidence, from how well its joints were seen and whether a frame jumps off the path.
 * A low number is left out of the overall score and is not shown as a firm reading.
 */
function annotateConfidence(metrics: MetricResult[], pool: Landmark[][], w: number, h: number, hand: Hand, view?: View): MetricResult[] {
  return metrics.map((metric) => {
    const chains = metricJoints(metric.key, 'batting', hand).flat();
    const joints = chains.length > 0 ? chains : [L.lShoulder, L.rShoulder, L.lHip, L.rHip];
    let visibility = pool.map((lm) => {
      const closed = isClosed(lm, w, h);
      const values = joints.map((index) => jointVisibility(lm, index, view, closed));
      return values.reduce((sum, value) => sum + value, 0) / values.length;
    });
    // Front view: judge the clearest half of the window. The frames either side of contact are where the shoulders
    // are closed and the picture is faintest; the hit itself is what is being scored.
    if (view === 'front' && visibility.length > 2) {
      visibility = [...visibility].sort((a, b) => b - a).slice(0, Math.ceil(visibility.length / 2));
    }
    const jumps: number[] = [];
    // Trunk from the joint positions (the far hip may be hidden); the clip's median when a frame has none
    const clipTrunk = medianTrunk(pool, w, h) || 1;
    for (let i = 1; i < pool.length - 1; i++) {
      const torso = trunkByPosition(pool[i], w, h) ?? clipTrunk;
      const closed = isClosed(pool[i], w, h);
      let worst = 0;
      for (const joint of joints) {
        const prev = pool[i - 1]?.[joint];
        const here = pool[i]?.[joint];
        const next = pool[i + 1]?.[joint];
        if (!prev || !here || !next) continue;
        // A joint that is not seen on one of the three frames has no measured path to jump along
        if (Math.min(jointVisibility(pool[i - 1], joint, view, isClosed(pool[i - 1], w, h)), jointVisibility(pool[i], joint, view, closed),
          jointVisibility(pool[i + 1], joint, view, isClosed(pool[i + 1], w, h))) < MIN_VISIBILITY) continue;
        const mid = { x: (prev.x + next.x) / 2, y: (prev.y + next.y) / 2 };
        worst = Math.max(worst, Math.hypot((here.x - mid.x) * w, (here.y - mid.y) * h) / torso);
      }
      jumps.push(worst);
    }
    const reading = judgeMetric({ visibility, jumps, spread: null, spreadLimit: metric.unit === '°' ? 40 : 0.5 });
    if (reading === 'low') {
      return { ...metric, confidence: 'low', excused: true, tip: CLEAR_IMAGE, clearReason: clearReasonFrom({ visibility, jumps }) };
    }
    return { ...metric, confidence: reading };
  });
}

/* ── Bowling: measured at release ──────────────────────────────────────────── */

/**
 * Finds the release (bowling hand at its highest, above the head) and measures the action there.
 * Returns null when no bowling action can be seen, e.g. someone standing or walking.
 */
export function bowlingAnalysis(
  frames: Landmark[][], hand: Hand, w: number, h: number, view: View = 'side', times?: number[], lengths?: BoneLengths,
): { metrics: MetricResult[]; keyFrame: number; elbow: ElbowCheck; unique: UniqueKey[] } | null {
  const smoothed = prepareFrames(frames);
  const arm = sides(hand);
  const p = (lm: Landmark[], i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  const shoulderMid = (lm: Landmark[]) => mid(p(lm, L.lShoulder), p(lm, L.rShoulder));
  const hipMid = (lm: Landmark[]) => mid(p(lm, L.lHip), p(lm, L.rHip));
  const torso = (lm: Landmark[]) => Math.max(1, dist(shoulderMid(lm), hipMid(lm)));

  // Release is inside the delivery stride, after the front foot lands and the arm comes up.
  // The highest hand in the run-up is not the release.
  const release = findReleaseFrame(frames, hand, w, h, times) ?? -1;
  if (release < 0) return null;
  // Lengths repair glitch frames for the angles only. The release frame itself was chosen on the raw points.
  const measured = repairBoneLengths(frames, w, h, lengths);
  const releaseLm = measured[release] ?? frames[release];
  const releaseSize = torso(releaseLm);
  const best = visible(releaseLm, arm.wrist, arm.shoulder) && releaseSize > 0
    ? (p(releaseLm, arm.shoulder).y - p(releaseLm, arm.wrist).y) / releaseSize
    : 0;
  const atRelease = frames[release];

  // Which foot is down at release? Normally the one opposite the bowling arm.
  const unique: UniqueKey[] = [];
  const normal = sides(hand);
  if (visible(atRelease, normal.ankle, normal.backAnkle)
    && p(atRelease, normal.backAnkle).y - p(atRelease, normal.ankle).y > 0.15 * torso(atRelease)) {
    unique.push('wrong-footed');
  }
  const side = sides(hand, unique.includes('wrong-footed'));

  const clock = times && times.length === frames.length ? times : frames.map((_, i) => i / 30);
  const aroundTime = (before: number, after: number) => measured.filter((_, i) => {
    const t = clock[i] ?? 0;
    const at = clock[release] ?? 0;
    return t >= at - before && t <= at + after;
  });
  const window = (before: number, after: number) => aroundTime(before / 30, after / 30);
  const measure = (pool: Landmark[][], needed: number[], fn: (lm: Landmark[]) => number) => {
    const values = pool.filter((lm) => visible(lm, ...needed)).map(fn).filter((v) => Number.isFinite(v));
    return values.length > 0 ? median(values) : null;
  };
  const around = window(2, 1);
  const core = [L.lShoulder, L.rShoulder, L.lHip, L.rHip];
  const armLean = measure([atRelease], [side.shoulder, side.wrist], (lm) => lean(p(lm, side.wrist), p(lm, side.shoulder)));
  const trunkLean = measure(around, core, (lm) => lean(shoulderMid(lm), hipMid(lm)));

  // Head stability through the delivery stride, relative to the hips, not the picture.
  // Smoothed so a noisy or smaller picture does not swing this one number.
  const smoothRelease = Math.min(smoothed.length - 1, Math.max(0, release));
  const headStability = headWobble(aroundTime(0.25, 0.1).length >= 3
    ? aroundTime(0.25, 0.1)
    : smoothed.slice(Math.max(0, smoothRelease - 8), smoothRelease + 3), w, h);

  const armReading = consistentArmAngle(
    window(4, 0)
      .filter((lm) => visible(lm, side.shoulder, side.elbow, side.wrist) && p(lm, side.wrist).y < p(lm, side.shoulder).y)
      .map((lm) => ({
        angle: angleAt(p(lm, side.shoulder), p(lm, side.elbow), p(lm, side.wrist)),
        upper: dist(p(lm, side.shoulder), p(lm, side.elbow)),
        fore: dist(p(lm, side.elbow), p(lm, side.wrist)),
      })),
  );
  const values: Record<string, number | null> = view === 'side'
    ? {
        frontKnee: measure([atRelease], [side.hip, side.knee, side.ankle], (lm) => angleAt(p(lm, side.hip), p(lm, side.knee), p(lm, side.ankle))),
        // From the arm coming over the shoulder up to release. A collapsed frame is left out.
        armStraightness: armReading.angle,
        armUpright: armLean,
        trunkTilt: trunkLean,
        headStability,
      }
    : {
        armHeight: armLean,
        sideBend: trunkLean,
        headLevel: measure(around, [EYES.left, EYES.right], (lm) => tilt(p(lm, EYES.left), p(lm, EYES.right))),
        frontFootLine: measure(around, [...core, side.ankle], (lm) => Math.abs(p(lm, side.ankle).x - hipMid(lm).x) / torso(lm)),
        frontArm: measure([atRelease], [...core, side.frontShoulder, side.frontElbow],
          (lm) => Math.abs(p(lm, side.frontElbow).x - p(lm, side.frontShoulder).x) / torso(lm)),
        headStability,
      };

  if (view === 'side' && values.frontKnee !== null && values.frontKnee < 125) unique.push('bent-front-knee');
  // A round arm is a side-on reading: the hand stays low because the arm points at the camera.
  // From in front that same shape is just the arm coming past the ear, so it is not flagged here.
  if (view === 'side' && best < 0.6) unique.push('round-arm');
  if (view === 'front' && values.sideBend !== null && values.sideBend > 45) unique.push('big-side-bend');
  const excused = unique.filter((key) => UNIQUE_ACTIONS[key].excused).map((key) => UNIQUE_ACTIONS[key].metric);

  const metrics = METRICS_BY_VIEW[view].bowling
    .filter((def) => values[def.key] !== null && values[def.key] !== undefined)
    .map((def) => ({
      ...def,
      value: values[def.key] as number,
      score: scoreFor(values[def.key] as number, def.ideal, def.tolerance, def.best),
      ...(excused.includes(def.key) ? { excused: true } : {}),
    }));
  const checked = annotateConfidence(metrics, around.length > 0 ? around : [atRelease], w, h, hand)
    .map((metric) => metric.key === 'armStraightness' && armReading.unreliable
      ? { ...metric, confidence: 'low' as const, excused: true, tip: CLEAR_IMAGE, clearReason: 'track' as const }
      : metric);
  return checked.length >= 2 ? { metrics: checked, keyFrame: release, elbow: elbowCheck(frames, release, side, p), unique } : null;
}

/* ── Bowling arm reference check ───────────────────────────────────────────── */

/** The law's limit on straightening of the elbow, from the arm reaching horizontal to release */
export const ELBOW_EXTENSION_LIMIT = 15;

/** How many frames before release to look for the arm passing horizontal (enough for slow motion) */
const ELBOW_LOOK_BACK = 60;
/** An elbow angle below this on a bowling arm above the shoulder is a misread pose, not a bend */
const ELBOW_MIN_ANGLE = 90;
/** The most straightening that is taken as a real reading, in degrees */
const ELBOW_MAX_BELIEVABLE = 60;

export type ElbowCheck = {
  /** Degrees the elbow straightened between the arm reaching horizontal and release; null if it could not be seen */
  extension: number | null;
  /** How many frames of that part of the action were seen. Two or three is typical at normal speed. */
  frames: number;
  /** Elbow angle at its most bent in that part of the action, and at release */
  mostBent: number | null;
  atRelease: number | null;
  /**
   * Degrees the elbow went past straight (hyperextension) in that part of the action; 0 if it did
   * not. Movement past straight is not straightening of a bent arm, so it is left out of `extension`.
   */
  hyperextension: number | null;
  /** What the arm did, in one word, for showing and saving with the result; null if there was no reading */
  kind: ElbowKind | null;
};

/** Smallest movement, in degrees, that is called extension or hyperextension; below it is camera noise */
export const ELBOW_NOTICEABLE = 3;

export type ElbowKind = 'extension' | 'hyperextension' | 'both' | 'none';

export const ELBOW_KIND_LABELS: Record<ElbowKind, string> = {
  extension: 'Extension',
  hyperextension: 'Hyperextension',
  both: 'Extension and hyperextension',
  none: 'Neither: the arm stayed straight',
};

/** Names what the elbow did from the two measured movements. */
export function elbowKind(extension: number, hyperextension: number): ElbowKind {
  const ext = extension >= ELBOW_NOTICEABLE, hyper = hyperextension >= ELBOW_NOTICEABLE;
  return ext && hyper ? 'both' : ext ? 'extension' : hyper ? 'hyperextension' : 'none';
}

/**
 * A reference reading for the bowling arm, to decide whether a closer look is worth it.
 *
 * What counts as extension: after the arm passes horizontal on the way up, the elbow bends, and
 * then straightens again before release. The figure is how far it straightened from its most bent
 * point in that stretch. An arm that stays straight all the way from horizontal reads zero.
 *
 * It is not a test of whether an action is legal: that needs several cameras in a laboratory.
 * From one camera the elbow angle also appears to change as the arm turns, so this can read high
 * or low. It is kept out of the technique score.
 *
 * Hyperextension is not counted. An elbow that bends backwards past straight looks, as a plain
 * angle, the same as one bent forwards by the same amount, so the side the forearm sits on is
 * tracked too. The side it is on when the arm is most bent is taken as the normal bend; a forearm
 * on the other side has gone past straight, and that frame is treated as a straight arm.
 */
function elbowCheck(
  frames: Landmark[][], release: number,
  side: { shoulder: number; elbow: number; wrist: number },
  p: (lm: Landmark[], i: number) => Point,
): ElbowCheck {
  // The arm's true proportions, as the longest each part is ever seen in the clip (in torso
  // lengths). A part that looks much shorter in a frame is pointing at the camera or has been
  // lost by the pose model, and an elbow angle read from it means nothing.
  const torso = (lm: Landmark[]) => Math.max(1, dist(mid(p(lm, L.lShoulder), p(lm, L.rShoulder)), mid(p(lm, L.lHip), p(lm, L.rHip))));
  const parts = (lm: Landmark[]) => ({
    upper: dist(p(lm, side.shoulder), p(lm, side.elbow)) / torso(lm),
    fore: dist(p(lm, side.elbow), p(lm, side.wrist)) / torso(lm),
  });
  const seen = frames.filter((lm) => visible(lm, L.lShoulder, L.rShoulder, L.lHip, L.rHip, side.shoulder, side.elbow, side.wrist)).map(parts);
  const longest = (values: number[]) => [...values].sort((x, y) => x - y)[Math.floor(values.length * 0.9)] ?? 0;
  const fullUpper = longest(seen.map((s) => s.upper)), fullFore = longest(seen.map((s) => s.fore));

  // For each frame: how far the elbow is from straight, signed by the side the forearm is on
  const bends: number[] = [];
  // Walk back from release while the upper arm is still above horizontal
  for (let i = release; i >= 0 && release - i <= ELBOW_LOOK_BACK; i--) {
    const lm = frames[i];
    if (!visible(lm, side.shoulder, side.elbow, side.wrist)) {
      // Losing the arm at release itself leaves nothing to measure from; earlier, skip the frame
      if (i === release) break;
      continue;
    }
    const shoulder = p(lm, side.shoulder), elbow = p(lm, side.elbow), wrist = p(lm, side.wrist);
    if (elbow.y > shoulder.y) break;
    const angle = angleAt(shoulder, elbow, wrist);
    const size = visible(lm, L.lShoulder, L.rShoulder, L.lHip, L.rHip) ? parts(lm) : null;
    // Not a believable bowling arm in this frame: folded past a right angle, or foreshortened
    const unreliable = angle < ELBOW_MIN_ANGLE || (size !== null && (size.upper < fullUpper * 0.6 || size.fore < fullFore * 0.6));
    if (unreliable) {
      if (i === release) break;
      continue;
    }
    const cross = (elbow.x - shoulder.x) * (wrist.y - elbow.y) - (elbow.y - shoulder.y) * (wrist.x - elbow.x);
    bends.unshift((180 - angle) * (cross < 0 ? -1 : 1));
  }
  if (bends.length < 2) return { extension: null, frames: bends.length, mostBent: null, atRelease: null, hyperextension: null, kind: null };
  // The side of the biggest bend is the normal one; anything on the other side is past straight
  const normal = Math.sign(bends.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a))) || 1;
  const flexion = bends.map((b) => b * normal);
  const angles = flexion.map((f) => 180 - Math.max(0, f));
  const atRelease = angles[angles.length - 1];
  const mostBent = Math.min(...angles);
  const extension = Math.max(0, atRelease - mostBent);
  const hyperextension = Math.max(0, -Math.min(...flexion));
  // More straightening than any real action shows means the pose was misread, not that the arm did it
  if (extension > ELBOW_MAX_BELIEVABLE) return { extension: null, frames: bends.length, mostBent: null, atRelease: null, hyperextension: null, kind: null };
  return { extension, frames: bends.length, mostBent, atRelease, hyperextension, kind: elbowKind(extension, hyperextension) };
}

/* ── Full result for the screen ────────────────────────────────────────────── */

export type Analysis = {
  metrics: MetricResult[];
  /** Index into the frames given of the position worth showing, and what to call it */
  keyFrame: number;
  keyLabel: string;
  /** Frames where a body could be seen */
  framesSeen: number;
  /** Height of the player as a share of the picture at the key frame (1 = fills it) */
  playerSize: number;
  /** Bowling only: the bowling arm reference check */
  elbow?: ElbowCheck;
  /** Styles noticed that differ from the textbook */
  unique: UniqueKey[];
  /** Plain reasons the picture was hard to read. The scores still stand when there are any. */
  warnings: string[];
  /** High, medium or low, from how well the body was tracked and how sure the event was. */
  confidence: ScoreConfidence;
};

export type AnalysisProblem = 'no-body' | 'no-action' | 'feet-out-of-frame';

export const ANALYSIS_PROBLEMS: Record<AnalysisProblem, string> = {
  'no-body': 'No one is clearly in frame.',
  'no-action': 'No bowling action was found after the front foot landed.',
  'feet-out-of-frame': 'Feet out of frame.',
};

/** Height from the highest to the lowest visible body point, as a share of the frame */
export function playerSize(lm: Landmark[]) {
  const ys = lm.filter((point, i) => (i === 0 || i >= 11) && (point.visibility ?? 0) >= MIN_VISIBILITY).map((point) => point.y);
  return ys.length >= 2 ? Math.max(...ys) - Math.min(...ys) : 0;
}

/** Frames per second implied by the timestamps, or null when the clip did not say. */
export function clipFrameRate(times?: number[]): number | null {
  if (!times || times.length < 2) return null;
  const span = (times[times.length - 1] ?? 0) - (times[0] ?? 0);
  if (span <= 0.05) return null;
  return (times.length - 1) / span;
}

export function capConfidence(value: ScoreConfidence, cap: ScoreConfidence): ScoreConfidence {
  return combineConfidence(value, cap);
}

/** How much to trust the number at the release or the contact, not at the last frame of the clip. */
export type CameraMotion = 'still' | 'pan' | 'zoom';

/** How far the picture must be enlarged so a person of `personPx` becomes at least 256px tall. */
export function upscaleFactor(personPx: number): number {
  if (!(personPx > 0)) return 1;
  return personPx >= 256 ? 1 : 256 / personPx;
}

/** Elbow angle in degrees. 180 is straight. Uses metres when world landmarks are present. */
export function elbowAngle3D(world: Landmark[] | undefined, hand: Hand): number | null {
  if (!world) return null;
  const shoulder = world[hand === 'right' ? L.rShoulder : L.lShoulder];
  const elbow = world[hand === 'right' ? L.rElbow : L.lElbow];
  const wrist = world[hand === 'right' ? L.rWrist : L.lWrist];
  if (!shoulder || !elbow || !wrist) return null;
  const v1 = { x: shoulder.x - elbow.x, y: shoulder.y - elbow.y, z: (shoulder.z ?? 0) - (elbow.z ?? 0) };
  const v2 = { x: wrist.x - elbow.x, y: wrist.y - elbow.y, z: (wrist.z ?? 0) - (elbow.z ?? 0) };
  const size = Math.hypot(v1.x, v1.y, v1.z) * Math.hypot(v2.x, v2.y, v2.z);
  if (size < 1e-8) return null;
  const cos = Math.min(1, Math.max(-1, (v1.x * v2.x + v1.y * v2.y + v1.z * v2.z) / size));
  return (Math.acos(cos) * 180) / Math.PI;
}

/** The picture elbow, used when world landmarks were not captured. Same check from either camera. */
export function elbowAngle2D(lm: Landmark[] | undefined, hand: Hand, w: number, h: number): number | null {
  if (!lm) return null;
  const shoulder = hand === 'right' ? L.rShoulder : L.lShoulder;
  const elbow = hand === 'right' ? L.rElbow : L.lElbow;
  const wrist = hand === 'right' ? L.rWrist : L.lWrist;
  if (!visible(lm, shoulder, elbow, wrist)) return null;
  const px = (i: number): Point => ({ x: lm[i].x * w, y: lm[i].y * h });
  return angleAt(px(shoulder), px(elbow), px(wrist));
}

export function readingConfidence(input: {
  frames: Landmark[][];
  keyFrame: number;
  times?: number[];
  ratio?: number;
  armAngle?: number | null;
  crowded?: boolean;
  motion?: CameraMotion;
  view?: View;
  /** Batter height in source pixels after a far read; replaces the share-of-frame size test */
  farPlayerPx?: number;
  /** Picture size in pixels, to tell whether the shoulders are closed */
  width?: number;
  height?: number;
}): ScoreConfidence {
  let confidence: ScoreConfidence = 'high';
  const worse = (next: ScoreConfidence) => { confidence = combineConfidence(confidence, next); };
  const frame = input.frames[Math.min(input.frames.length - 1, Math.max(0, input.keyFrame))];
  const sizes = input.frames.map((lm) => playerSize(lm)).filter((value) => value > 0.05).sort((a, b) => a - b);
  const typical = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0;
  const frameSize = frame ? playerSize(frame) : 0;
  // One collapsed frame is not a player who was far away. Use the size the rest of the clip shows.
  const size = frameSize > 0 && typical > 0 && frameSize < typical * 0.75 ? typical : frameSize;
  // A small figure, or a moving broadcast camera, is not a net close-up.
  if (input.farPlayerPx !== undefined) {
    // A far read crops the batter, so share of frame says nothing: 11% of a 4K picture is still 300 pixels
    if (input.farPlayerPx < FAR_SMALL_PLAYER_PX || input.motion === 'pan' || input.motion === 'zoom') worse('low');
  } else if (size < 0.25 || input.motion === 'pan' || input.motion === 'zoom') worse('low');
  else if (size < 0.36) worse('medium');
  if (frame) {
    const joints = [L.lShoulder, L.rShoulder, L.lElbow, L.rElbow, L.lWrist, L.rWrist, L.lHip, L.rHip, L.lKnee, L.rKnee];
    // Front view, shoulders closed: the clearer side of each pair stands for both
    const closed = input.view === 'front' && input.width != null && input.height != null && isClosed(frame, input.width, input.height);
    const seen = joints.map((i) => jointVisibility(frame, i, input.view, closed));
    const meanVis = seen.reduce((sum, v) => sum + v, 0) / seen.length;
    if (meanVis < 0.5) worse('low');
    else if (meanVis < 0.7) worse('medium');
    if (!visible(frame, L.lAnkle) && !visible(frame, L.rAnkle)) worse('low');
  }
  if (input.armAngle != null) {
    // Side-on, a bowling arm under about 140° is not a readable release. Front-on foreshortens
    // a straight arm, so only a clearly folded elbow hides the score.
    const lowCut = input.view === 'front' ? 95 : 140;
    const midCut = input.view === 'front' ? 115 : 155;
    if (input.armAngle < lowCut) worse('low');
    else if (input.armAngle < midCut) worse('medium');
  }
  if (input.crowded && input.ratio != null && input.ratio < 0.5) worse('low');
  // Between a clear side-on and a clear front-on is a three-quarter view.
  if (input.ratio != null && input.ratio > 0.28 && input.ratio < 0.48) worse('medium');
  const fps = clipFrameRate(input.times);
  if (fps != null && fps < 12) worse('low');
  else if (fps != null && fps < 20) worse('medium');
  if (input.crowded) worse('medium');
  return confidence;
}

/** Scores a clip and picks the position to show. Says why when it cannot. */
/** Under this many pixels tall in the source, a batter is too small for every number to be trusted */
export const FAR_SMALL_PLAYER_PX = 120;

export type ClipContext = {
  /** Set after a far-distance read: the batter's height in source pixels. Size is then judged by it, not by share of frame. */
  farPlayerPx?: number;
  /** Times of frames where the camera panned or zoomed (far read). The stroke is not looked for within PAN_QUIET seconds after them. */
  panTimes?: number[];
  /** Far clips: the bat read from the picture around contact. Absent until it has been read. */
  batRead?: BatRead | null;
  /** World landmarks, one body per frame, in metres. Same order as `frames`. */
  world?: Landmark[][];
  /** Camera movement seen in the background, not in the player. */
  motion?: CameraMotion;
  /** Another person stays in frame. A bowling release cannot be timed cleanly then. */
  crowded?: boolean;
  /** Segment lengths from a T-pose. Without them the clip's own middle lengths are used. */
  lengths?: BoneLengths;
  /** Ball-on-bat time, when the picture showed it. Measures at contact use this frame. */
  contactTime?: number;
  /** Ball centre at contact, 0 to 1 of the picture, for the eyes-on-the-ball check. */
  ballPoint?: Point | null;
  /** When the bowler starts the run-up. Eyes level is judged from here. */
  stanceFrom?: number | null;
  /** When the bowler jumps. */
  liftAt?: number | null;
};

export function analyseDetailed(
  frames: Landmark[][], mode: Mode, hand: Hand, w: number, h: number, shotType?: ShotType, view: View = 'side', times?: number[], context?: ClipContext,
): { ok: true; analysis: Analysis } | { ok: false; problem: AnalysisProblem } {
  const framesSeen = frames.filter((lm) => visible(lm, L.lShoulder, L.rShoulder) || visible(lm, L.lHip, L.rHip)).length;
  const feet = frames.filter((lm) => visible(lm, L.lAnkle) || visible(lm, L.rAnkle)).length;
  const feetMissing = frames.length > 0 && feet < frames.length * 0.4;
  if (framesSeen < 4) return { ok: false, problem: feetMissing ? 'feet-out-of-frame' : 'no-body' };

  const detected = detectView(frames, w, h);
  // The view is detected before scoring now, so the chosen view is always the one scored and there is no mismatch to warn about.
  const resolved = { view };
  const warnings: string[] = [];
  if (feetMissing) warnings.push('feet out of frame');
  if (context?.motion === 'pan' || context?.motion === 'zoom') warnings.push('The phone moved. No pan or zoom.');
  const fps = clipFrameRate(times);
  if (fps != null && fps < 20) warnings.push(LOW_FPS_MESSAGE);

  const sampled = resampleClip(frames, times);
  if (mode === 'bowling') {
    const result = bowlingAnalysis(sampled.frames, hand, w, h, resolved.view, sampled.times, context?.lengths);
    if (!result) return { ok: false, problem: framesSeen < MIN_FRAMES ? 'no-body' : 'no-action' };
    const keyFrame = sampled.toOriginal(result.keyFrame);
    const arm = elbowAngle3D(context?.world?.[keyFrame], hand)
      ?? elbowAngle2D(frames[keyFrame], hand, w, h)
      ?? result.metrics.find((metric) => metric.key === 'armStraightness')?.value
      ?? null;
    const shoulder = hand === 'right' ? L.rShoulder : L.lShoulder;
    const wrist = hand === 'right' ? L.rWrist : L.lWrist;
    const leanAt = frames[keyFrame] && visible(frames[keyFrame], shoulder, wrist)
      ? lean(
        { x: frames[keyFrame][wrist].x * w, y: frames[keyFrame][wrist].y * h },
        { x: frames[keyFrame][shoulder].x * w, y: frames[keyFrame][shoulder].y * h },
      )
      : null;
    if (resolved.view === 'side' && leanAt != null && leanAt > 55) warnings.push('The bowling arm is not coming over the shoulder.');
    const confidence = readingConfidence({
      frames, keyFrame, times, ratio: detected.ratio, armAngle: arm, motion: context?.motion, view: resolved.view,
      crowded: resolved.view === 'side' && leanAt != null && leanAt > 55,
    });
    result.metrics.forEach((metric) => { if (metric.confidence !== 'low') metric.confidence = confidence; });
    const sizes = frames.map((lm) => playerSize(lm)).filter((size) => size > 0.05);
    const medSize = sizes.length ? [...sizes].sort((a, b) => a - b)[Math.floor(sizes.length / 2)] : 1;
    const far = medSize < 0.42 || playerSize(frames[keyFrame] ?? []) < 0.28;
    const folded = resolved.view !== 'front' && arm != null && arm < 140;
    const panning = context?.motion === 'pan' || context?.motion === 'zoom';
    // A far, folded, crowded or panning bowler has no release we can time. The number stays hidden.
    if (panning || far || folded || context?.crowded) return { ok: false, problem: 'no-action' };
    return {
      ok: true,
      analysis: {
        ...result, keyFrame, keyLabel: 'At release', framesSeen,
        playerSize: playerSize(frames[keyFrame] ?? frames[0]), warnings, unique: result.unique, confidence,
      },
    };
  }

  const farBat: FarBat | undefined = context?.farPlayerPx !== undefined || context?.contactTime != null || context?.stanceFrom != null || context?.ballPoint
    ? { bat: context?.batRead ?? null, contactTime: context?.contactTime, ball: context?.ballPoint ?? null, stanceFrom: context?.stanceFrom, liftAt: context?.liftAt }
    : undefined;
  const metrics = analyse(sampled.frames, 'batting', hand, w, h, shotType, resolved.view, sampled.times, context?.lengths, context?.panTimes, farBat);
  if (!metrics) return { ok: false, problem: feetMissing ? 'feet-out-of-frame' : 'no-body' };
  const contact = findContact(sampled.frames, hand, w, h, sampled.times, shotType, context?.panTimes, resolved.view, context?.farPlayerPx !== undefined);
  let keyFrame = sampled.toOriginal(contact.frame);
  if (context?.contactTime != null && times && times.length) {
    let best = 0;
    for (let i = 1; i < times.length; i++) if (Math.abs(times[i] - context.contactTime) < Math.abs(times[best] - context.contactTime)) best = i;
    keyFrame = best;
  }
  const confidence = combineConfidence(
    readingConfidence({ frames, keyFrame, times, ratio: detected.ratio, motion: context?.motion, farPlayerPx: context?.farPlayerPx, view: resolved.view, width: w, height: h }),
    contact.confidence,
  );
  metrics.forEach((metric) => { if (metric.confidence !== 'low') metric.confidence = confidence; });
  return {
    ok: true,
    analysis: {
      metrics, keyFrame, keyLabel: 'At contact (estimated)', framesSeen,
      playerSize: playerSize(frames[keyFrame] ?? frames[0]), warnings, unique: [], confidence,
    },
  };
}

const SAMPLE_FPS = 30;

function lerpLandmark(a: Landmark, b: Landmark, u: number): Landmark {
  const av = a?.visibility ?? 0;
  const bv = b?.visibility ?? 0;
  if (av >= MIN_VISIBILITY && bv < MIN_VISIBILITY) return { ...a };
  if (bv >= MIN_VISIBILITY && av < MIN_VISIBILITY) return { ...b };
  return {
    x: (a?.x ?? 0) + ((b?.x ?? 0) - (a?.x ?? 0)) * u,
    y: (a?.y ?? 0) + ((b?.y ?? 0) - (a?.y ?? 0)) * u,
    z: (a?.z ?? 0) + ((b?.z ?? 0) - (a?.z ?? 0)) * u,
    visibility: Math.min(av, bv),
  };
}

/** Even samples at 30fps so a 10fps clip is not scored on a different clock from a 50fps one. */
export function resampleClip(frames: Landmark[][], times?: number[]): {
  frames: Landmark[][];
  times: number[];
  toOriginal: (index: number) => number;
} {
  const identity = {
    frames,
    times: times && times.length === frames.length ? times : frames.map((_, i) => i / SAMPLE_FPS),
    toOriginal: (index: number) => Math.min(frames.length - 1, Math.max(0, index)),
  };
  const fps = clipFrameRate(times);
  if (!times || times.length !== frames.length || frames.length < 2 || fps == null || fps >= 24) return identity;
  const start = times[0] ?? 0;
  const end = times[times.length - 1] ?? start;
  const step = 1 / SAMPLE_FPS;
  const outFrames: Landmark[][] = [];
  const outTimes: number[] = [];
  for (let t = start; t <= end + 1e-6; t += step) {
    let hi = times.findIndex((time) => time >= t - 1e-6);
    if (hi < 0) hi = times.length - 1;
    const lo = Math.max(0, hi === 0 ? 0 : hi - 1);
    const span = (times[hi] ?? 0) - (times[lo] ?? 0);
    const u = hi === lo || span <= 0 ? 0 : ((t - (times[lo] ?? 0)) / span);
    const count = Math.max(frames[lo]?.length ?? 0, frames[hi]?.length ?? 0);
    outFrames.push(Array.from({ length: count }, (_, joint) => lerpLandmark(frames[lo][joint], frames[hi][joint], Math.min(1, Math.max(0, u)))));
    outTimes.push(Math.min(end, t));
  }
  if (outFrames.length < 4) return identity;
  return {
    frames: outFrames,
    times: outTimes,
    toOriginal: (index: number) => {
      const at = outTimes[Math.min(outTimes.length - 1, Math.max(0, index))] ?? start;
      let best = 0;
      let bestGap = Infinity;
      times.forEach((time, i) => {
        const gap = Math.abs(time - at);
        if (gap < bestGap) { bestGap = gap; best = i; }
      });
      return best;
    },
  };
}

function combineConfidence(a: ScoreConfidence, b: ScoreConfidence): ScoreConfidence {
  const rank: Record<ScoreConfidence, number> = { low: 0, medium: 1, high: 2 };
  return rank[a] <= rank[b] ? a : b;
}

/* ── For drawing the figure ────────────────────────────────────────────────── */

/** The joints each angle is taken at, for labelling the figure: [a, joint, c] */
export function metricJoints(key: string, mode: Mode, hand: Hand): [number, number, number][] {
  const right = hand === 'right';
  const front = right
    ? { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist, hip: L.lHip, knee: L.lKnee, ankle: L.lAnkle }
    : { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist, hip: L.rHip, knee: L.rKnee, ankle: L.rAnkle };
  const back = right
    ? { shoulder: L.rShoulder, elbow: L.rElbow, wrist: L.rWrist }
    : { shoulder: L.lShoulder, elbow: L.lElbow, wrist: L.lWrist };
  switch (key) {
    case 'frontKnee': return [[front.hip, front.knee, front.ankle]];
    case 'armStraightness': return [[back.shoulder, back.elbow, back.wrist]];
    case 'frontElbow': return [[front.shoulder, front.elbow, front.wrist]];
    case 'backElbow': return mode === 'batting' ? [[back.shoulder, back.elbow, back.wrist]] : [];
    case 'kneeFlex': return [[L.lHip, L.lKnee, L.lAnkle], [L.rHip, L.rKnee, L.rAnkle]];
    case 'headLevel':
    case 'eyesOnBall': return [[2, 0, 5]];
    default: return [];
  }
}

export type Guide = {
  /** Line to draw, in the same 0 to 1 units as the landmarks */
  from: { x: number; y: number };
  to: { x: number; y: number };
  /** A plumb line is dashed and stands for "should be above this point" */
  plumb?: boolean;
};

/**
 * Lines that show a measure which is not a joint angle: how level the eyes are, how upright
 * the arm or trunk is, whether the head is over the front foot.
 */
export function metricGuides(key: string, lm: Landmark[], mode: Mode, hand: Hand): Guide[] {
  const seen = (...indices: number[]) => visible(lm, ...indices);
  const at = (i: number) => ({ x: lm[i].x, y: lm[i].y });
  const between = (a: number, b: number) => ({ x: (lm[a].x + lm[b].x) / 2, y: (lm[a].y + lm[b].y) / 2 });
  // Stretches a short line (between the eyes, say) so its slope can be seen
  const stretched = (a: { x: number; y: number }, b: { x: number; y: number }, factor: number): Guide => {
    const centre = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    return {
      from: { x: centre.x + (a.x - centre.x) * factor, y: centre.y + (a.y - centre.y) * factor },
      to: { x: centre.x + (b.x - centre.x) * factor, y: centre.y + (b.y - centre.y) * factor },
    };
  };
  const bowlingArm = hand === 'right' ? { shoulder: L.rShoulder, wrist: L.rWrist } : { shoulder: L.lShoulder, wrist: L.lWrist };
  const frontLeg = hand === 'right' ? { knee: L.lKnee, ankle: L.lAnkle } : { knee: L.rKnee, ankle: L.rAnkle };
  const core = [L.lShoulder, L.rShoulder, L.lHip, L.rHip];

  switch (key) {
    case 'armHeight':
    case 'armUpright':
      return seen(bowlingArm.shoulder, bowlingArm.wrist) ? [{ from: at(bowlingArm.shoulder), to: at(bowlingArm.wrist) }] : [];
    case 'sideBend':
    case 'trunkTilt':
      return seen(...core) ? [{ from: between(L.lHip, L.rHip), to: between(L.lShoulder, L.rShoulder) }] : [];
    case 'headLevel':
      return seen(EYES.left, EYES.right) ? [stretched(at(EYES.left), at(EYES.right), 4)] : [];
    case 'eyesOnBall':
      return seen(0, EYES.left, EYES.right) ? [{ from: at(0), to: { x: (lm[EYES.left].x + lm[EYES.right].x) / 2, y: lm[0].y } }] : [];
    case 'shoulderLevel':
      return seen(L.lShoulder, L.rShoulder) ? [stretched(at(L.lShoulder), at(L.rShoulder), 1.4)] : [];
    case 'batSwingPlane':
      return mode === 'batting' && seen(L.lWrist, L.rWrist) ? [stretched(at(L.lWrist), at(L.rWrist), 3)] : [];
    case 'headOverFront':
      return seen(L.nose, frontLeg.ankle) ? [{ from: at(frontLeg.ankle), to: { x: lm[frontLeg.ankle].x, y: lm[L.nose].y }, plumb: true }] : [];
    case 'headOverKnee':
      return seen(L.nose, frontLeg.knee) ? [{ from: at(frontLeg.knee), to: { x: lm[frontLeg.knee].x, y: lm[L.nose].y }, plumb: true }] : [];
    case 'frontFootLine':
      return seen(...core, frontLeg.ankle)
        ? [{ from: between(L.lHip, L.rHip), to: { x: between(L.lHip, L.rHip).x, y: lm[frontLeg.ankle].y }, plumb: true }]
        : [];
    default:
      return [];
  }
}

/** A measured value as text: "172°" or "0.12". A figure that is not a number is not guessed. */
export function formatValue(m: { unit: string; value: number }) {
  if (!Number.isFinite(m.value)) return 'not enough to judge';
  return m.unit === '°' ? `${Math.round(m.value)}°` : m.value.toFixed(2);
}

/** The target range as text: "165° to 180°" or "under 0.15" */
export function formatRange(m: { unit: string; ideal: [number, number] }) {
  const [lo, hi] = m.ideal;
  if (m.unit === '°') return `${lo}° to ${hi}°`;
  return lo === 0 ? `under ${hi}` : `${lo} to ${hi}`;
}
