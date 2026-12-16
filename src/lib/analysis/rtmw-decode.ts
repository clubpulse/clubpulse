/**
 * RTMW / RTMPose (OpenMMLab mmpose, Apache-2.0) decoding and geometry. Pure TypeScript, no runtime.
 * NOT YET MEASURED: nothing here is wired into the Analyse page, and it has not been run against a real
 * ONNX file in the browser. The sizes, channel order and mapping rows below were confirmed on real crops in the
 * side-by-side test; the score calibrations are provisional or missing (see SCORE_CALIBRATION).
 *
 * The runtime glue (onnxruntime-web, model download and cache) is a separate file and is not in this PR.
 *
 * Chosen model (Ishwar, 14 Dec 2026): RTMPose-m (body7, 256x192, 17 keypoints, 54 MB ONNX) is the pose model on
 * the cropped batter, with no other pose model behind it: if the model cannot load, the read says so. RTMW-l (229 MB,
 * about 7x slower, not clearly more accurate on the crop) is kept here, not as the default, for later grip and
 * hand work.
 *
 * Hosting: the official files are zips on download.openmmlab.com, but the browser needs the extracted
 * end2end.onnx (about 229 MB for RTMW-l, 54 MB for RTMPose-m). Plan to self-host under public/ or on Hugging Face.
 * Check Vercel's static file size limit before committing either, and never put a clip there.
 *
 * Pipeline: batter box -> padded box with the model's aspect -> affine crop to the model input ->
 * tensor -> model -> SimCC decode -> keypoints in input pixels -> back to full-frame normalised landmarks ->
 * 33-point layout that pose-metrics.ts and the accuracy layer already read.
 */

import type { Box } from '@/lib/analysis/player-track';
import type { Landmark } from '@/lib/analysis/pose-metrics';

export type Size = { width: number; height: number };

/**
 * Model input sizes, width x height in pixels. Confirmed on the real ONNX files for rtmw-l (288x384) and
 * rtmpose-m (192x256). rtmw-m is UNVERIFIED: read its input shape from the file before using it.
 */
export const MODEL_INPUT = {
  'rtmw-l': { width: 288, height: 384 },
  'rtmw-m': { width: 192, height: 256 },
  'rtmpose-m': { width: 192, height: 256 },
} as const satisfies Record<string, Size>;

export type PoseModel = keyof typeof MODEL_INPUT;
/** The pose model on the cropped batter. There is no fallback model: when this cannot load, the read fails with a clear message. */
export const DEFAULT_POSE_MODEL: PoseModel = 'rtmpose-m';
/** Input sizes not yet read from a real file */
export const UNVERIFIED_INPUT: readonly PoseModel[] = ['rtmw-m'];

/** Official preprocessing numbers (mmpose config). */
export const MEAN = [123.675, 116.28, 103.53] as const;
export const STD = [58.395, 57.12, 57.375] as const;
/** SimCC resolves each pixel into this many bins */
export const SIMCC_SPLIT = 2;
/** The box around the person is widened by this before cropping (mmpose default) */
export const BOX_PADDING = 1.25;

// ---------- crop geometry ----------

/** Centre and size of the area the model sees, in pixels of the displayed frame */
export type ModelBox = { cx: number; cy: number; w: number; h: number };

/** Padded box with the model's width/height ratio, centred on the person. Never changes the centre. */
export function modelBox(body: Box, input: Size, padding = BOX_PADDING): ModelBox {
  const aspect = input.width / input.height;
  let w = body.w * padding;
  let h = body.h * padding;
  if (w > h * aspect) h = w / aspect;
  else w = h * aspect;
  return { cx: body.x + body.w / 2, cy: body.y + body.h / 2, w, h };
}

/**
 * The transform that draws the model box onto the model input: input = (frame - topLeft) * scale.
 * No rotation, so a canvas drawImage(video, sx, sy, sw, sh, 0, 0, inputW, inputH) does the same thing.
 * Areas outside the frame are filled black by the canvas, as the mmpose affine warp does.
 */
export function cropSource(box: ModelBox): { sx: number; sy: number; sw: number; sh: number } {
  return { sx: box.cx - box.w / 2, sy: box.cy - box.h / 2, sw: box.w, sh: box.h };
}

export type ChannelOrder = 'rgb' | 'bgr';

/**
 * RGBA pixels already drawn at the model input size, to a normalised CHW float tensor.
 * 'rgb' is correct: the export's pipeline.json has to_rgb: true, and RGB scored higher than BGR on real crops.
 * rtmlib feeds BGR and is NOT the reference for channel order.
 */
export function toTensor(rgba: ArrayLike<number>, input: Size, order: ChannelOrder = 'rgb'): Float32Array {
  const plane = input.width * input.height;
  if (rgba.length < plane * 4) throw new Error('image is smaller than the model input');
  const out = new Float32Array(plane * 3);
  const first = order === 'rgb' ? 0 : 2;
  const third = order === 'rgb' ? 2 : 0;
  for (let i = 0; i < plane; i++) {
    out[i] = (rgba[i * 4 + first] - MEAN[0]) / STD[0];
    out[plane + i] = (rgba[i * 4 + 1] - MEAN[1]) / STD[1];
    out[2 * plane + i] = (rgba[i * 4 + third] - MEAN[2]) / STD[2];
  }
  return out;
}

// ---------- SimCC decoding ----------

export type Keypoint = { x: number; y: number; score: number };

/**
 * SimCC output to keypoints in model-input pixels.
 * simccX is [K, input.width * split] and simccY is [K, input.height * split], flattened row by row.
 * Each keypoint is the arg-max of its x row and of its y row. The score is the smaller of the two peaks
 * (mmpose get_simcc_maximum). Keep the min: current rtmlib averages the two instead, so a calibration fitted here
 * only holds for the min. The ONNX SDK exports have normalize: false, so scores are raw SimCC peaks, not 0..1.
 * A keypoint whose score is not above zero is returned at (-1, -1) with score 0.
 * The score is NOT a 0..1 visibility and is not on the same scale (see scoreToVisibility).
 */
export function decodeSimcc(simccX: ArrayLike<number>, simccY: ArrayLike<number>, count: number, input: Size, split = SIMCC_SPLIT): Keypoint[] {
  const wx = Math.round(input.width * split);
  const hy = Math.round(input.height * split);
  if (simccX.length < count * wx || simccY.length < count * hy) throw new Error('SimCC output is shorter than expected');
  const out: Keypoint[] = [];
  for (let k = 0; k < count; k++) {
    const [ix, vx] = argmax(simccX, k * wx, wx);
    const [iy, vy] = argmax(simccY, k * hy, hy);
    const score = Math.min(vx, vy);
    out.push(score > 0 ? { x: ix / split, y: iy / split, score } : { x: -1, y: -1, score: 0 });
  }
  return out;
}

function argmax(a: ArrayLike<number>, start: number, length: number): [number, number] {
  let best = 0;
  let value = a[start];
  for (let i = 1; i < length; i++) {
    const v = a[start + i];
    if (v > value) { value = v; best = i; }
  }
  return [best, value];
}

/**
 * Keypoints in model-input pixels to normalised full-frame coordinates (0..1 of the displayed frame).
 * Pixel based, so a portrait frame is right. A keypoint the model did not find stays at score 0.
 */
export function keypointsToFrame(points: Keypoint[], box: ModelBox, input: Size, frame: Size): Keypoint[] {
  return points.map((p) => {
    if (p.score <= 0) return { x: 0, y: 0, score: 0 };
    const fx = (p.x / input.width) * box.w + box.cx - box.w / 2;
    const fy = (p.y / input.height) * box.h + box.cy - box.h / 2;
    return { x: fx / frame.width, y: fy / frame.height, score: p.score };
  });
}

export type ScoreCalibration = {
  /** Raw score that maps to a visibility of 0.5 */
  midpoint: number;
  slope: number;
  /** True until the value is fitted on enough clips */
  provisional: boolean;
};

/**
 * Raw SimCC score to a 0..1 value that stands in for a 0..1 visibility, per model. A score is never used
 * without one: the raw scores are not on a 0..1 scale (RTMW-l core joints 0.64 to 5.73, median 3.5; RTMPose-m
 * about 0.2 to 0.9), so an identity fallback would read as full visibility for every joint.
 *
 * Both are PROVISIONAL, measured on the two clips (pooled, 3,016 core-joint min(vx, vy) scores). Rule: the midpoint
 * is the 19th percentile, so 81% of core joints land at or above 0.5 (a share chosen so ordinary clips read cleanly), and the
 * slope is ln(81) / (p90 - p10), so the p10 to p90 spread of the scores is as wide as the logistic's 10% to 90%
 * band (the logistic is centred on p19, so p10 lands near 0.3 and p90 above 0.9).
 * rtmpose-m: p10 0.494, p19 0.538, p50 0.628, p90 0.746, slope 4.394 / 0.252 = 17.4, rounded to 18.
 * rtmw-l: p19 2.996, slope 2.51. rtmw-m is not fitted, so calibrationFor throws for it.
 */
export const SCORE_CALIBRATION: Partial<Record<PoseModel, ScoreCalibration>> = {
  'rtmw-l': { midpoint: 3.0, slope: 2.5, provisional: true },
  'rtmpose-m': { midpoint: 0.54, slope: 18, provisional: true },
};

export function calibrationFor(model: PoseModel): ScoreCalibration {
  const c = SCORE_CALIBRATION[model];
  if (!c) throw new Error(`${model} has no score calibration yet; fit one before using its scores`);
  return c;
}

/** Raw score to a 0..1 visibility with the model's calibration, which is required. */
export function scoreToVisibility(score: number, calibration: ScoreCalibration): number {
  if (!Number.isFinite(score) || score <= 0) return 0;
  return 1 / (1 + Math.exp(-calibration.slope * (score - calibration.midpoint)));
}

// ---------- layout mapping ----------

/**
 * COCO-WholeBody 133 layout (what RTMW outputs). "Left" is the player's own left, as in the 33-point layout.
 *   0-16    body (COCO 17): nose, eyes, ears, shoulders, elbows, wrists, hips, knees, ankles
 *   17-22   feet: left big toe, left small toe, left heel, right big toe, right small toe, right heel
 *   23-90   face, 68 points (23 + the usual 68-point index)
 *   91-111  left hand, 21 points (0 wrist, 1-4 thumb, 5-8 index, 9-12 middle, 13-16 ring, 17-20 pinky)
 *   112-132 right hand, 21 points, same order
 */
export const WHOLEBODY_COUNT = 133;
export const COCO_COUNT = 17;

/**
 * For each landmark 0..32 of the 33-point layout, the RTMW index that stands in for it. This is the whole mapping,
 * written out so it can be read and tested. Entries marked approx are not the same anatomical point as
 * the layout's; nothing in the analysis uses them (it reads shoulders, elbows, wrists, hips, knees, ankles,
 * heels and foot index), so they only affect the drawn skeleton. The face rows (23 + 36, 39, 42, 45, 48, 54) and
 * the hand rows (91 and 112, thumb at +3) were confirmed on real crops.
 */
export const LAYOUT33_FROM_RTMW: readonly { slot: number; name: string; rtmw: number; approx?: boolean }[] = [
  { slot: 0, name: 'nose', rtmw: 0 },
  { slot: 1, name: 'left eye inner', rtmw: 23 + 42, approx: true },
  { slot: 2, name: 'left eye', rtmw: 1 },
  { slot: 3, name: 'left eye outer', rtmw: 23 + 45, approx: true },
  { slot: 4, name: 'right eye inner', rtmw: 23 + 39, approx: true },
  { slot: 5, name: 'right eye', rtmw: 2 },
  { slot: 6, name: 'right eye outer', rtmw: 23 + 36, approx: true },
  { slot: 7, name: 'left ear', rtmw: 3 },
  { slot: 8, name: 'right ear', rtmw: 4 },
  { slot: 9, name: 'mouth left', rtmw: 23 + 54, approx: true },
  { slot: 10, name: 'mouth right', rtmw: 23 + 48, approx: true },
  { slot: 11, name: 'left shoulder', rtmw: 5 },
  { slot: 12, name: 'right shoulder', rtmw: 6 },
  { slot: 13, name: 'left elbow', rtmw: 7 },
  { slot: 14, name: 'right elbow', rtmw: 8 },
  { slot: 15, name: 'left wrist', rtmw: 9 },
  { slot: 16, name: 'right wrist', rtmw: 10 },
  { slot: 17, name: 'left pinky', rtmw: 91 + 17, approx: true },
  { slot: 18, name: 'right pinky', rtmw: 112 + 17, approx: true },
  { slot: 19, name: 'left index', rtmw: 91 + 5, approx: true },
  { slot: 20, name: 'right index', rtmw: 112 + 5, approx: true },
  { slot: 21, name: 'left thumb', rtmw: 91 + 3, approx: true },
  { slot: 22, name: 'right thumb', rtmw: 112 + 3, approx: true },
  { slot: 23, name: 'left hip', rtmw: 11 },
  { slot: 24, name: 'right hip', rtmw: 12 },
  { slot: 25, name: 'left knee', rtmw: 13 },
  { slot: 26, name: 'right knee', rtmw: 14 },
  { slot: 27, name: 'left ankle', rtmw: 15 },
  { slot: 28, name: 'right ankle', rtmw: 16 },
  { slot: 29, name: 'left heel', rtmw: 19 },
  { slot: 30, name: 'right heel', rtmw: 22 },
  { slot: 31, name: 'left foot index', rtmw: 17 },
  { slot: 32, name: 'right foot index', rtmw: 20 },
];

/** RTMPose-m (COCO 17) has no feet, hands or face detail. These layout landmarks stay missing (visibility 0). */
export const LAYOUT33_FROM_COCO17: readonly { slot: number; coco: number }[] = [
  { slot: 0, coco: 0 }, { slot: 2, coco: 1 }, { slot: 5, coco: 2 }, { slot: 7, coco: 3 }, { slot: 8, coco: 4 },
  { slot: 11, coco: 5 }, { slot: 12, coco: 6 }, { slot: 13, coco: 7 }, { slot: 14, coco: 8 }, { slot: 15, coco: 9 },
  { slot: 16, coco: 10 }, { slot: 23, coco: 11 }, { slot: 24, coco: 12 }, { slot: 25, coco: 13 }, { slot: 26, coco: 14 },
  { slot: 27, coco: 15 }, { slot: 28, coco: 16 },
];

export type LabelledPoint = { label: string; x: number; y: number; visibility: number };

export type WholeBodyFrame = {
  /** 33 landmarks in the 33-point order, normalised to the full frame. z is left unset (RTMW has no depth). */
  landmarks: Landmark[];
  /** Kept for grip and foot work later. Not used by any metric in this PR. */
  hands: { left: LabelledPoint[]; right: LabelledPoint[] };
  feet: { left: LabelledPoint[]; right: LabelledPoint[] };
};

const HAND_NAMES = ['wrist', 'thumb 1', 'thumb 2', 'thumb 3', 'thumb tip', 'index 1', 'index 2', 'index 3', 'index tip',
  'middle 1', 'middle 2', 'middle 3', 'middle tip', 'ring 1', 'ring 2', 'ring 3', 'ring tip',
  'pinky 1', 'pinky 2', 'pinky 3', 'pinky tip'];

const labelled = (p: Keypoint, label: string, calibration: ScoreCalibration): LabelledPoint =>
  ({ label, x: p.x, y: p.y, visibility: scoreToVisibility(p.score, calibration) });

const missing = (): Landmark => ({ x: 0, y: 0, visibility: 0 });

/**
 * 133 whole-body keypoints (already in full-frame normalised coordinates) to the 33-point layout.
 * World landmarks are not produced: RTMW has no depth. Nothing under src/ reads world landmarks, and z is
 * only read as `p.z ?? 0`, so the elbow angle check (pose-metrics.ts, the 3D dot product) becomes a 2D
 * angle. A foreshortened elbow therefore reads straighter than it is; the gate must not trust that angle
 * from this model. This is a known gap, not something this module hides.
 */
export function mapWholeBody(points: Keypoint[], model: 'rtmw-l' | 'rtmw-m' = 'rtmw-l', calibration: ScoreCalibration = calibrationFor(model)): WholeBodyFrame {
  if (points.length !== WHOLEBODY_COUNT) throw new Error(`expected ${WHOLEBODY_COUNT} keypoints, got ${points.length}`);
  const landmarks: Landmark[] = LAYOUT33_FROM_RTMW.map(({ rtmw }) => {
    const p = points[rtmw];
    return p.score > 0 ? { x: p.x, y: p.y, visibility: scoreToVisibility(p.score, calibration) } : missing();
  });
  const hand = (start: number, side: string) => HAND_NAMES.map((n, i) => labelled(points[start + i], `${side} hand ${n}`, calibration));
  const foot = (start: number, side: string) => [
    labelled(points[start], `${side} big toe`, calibration), labelled(points[start + 1], `${side} small toe`, calibration),
    labelled(points[start + 2], `${side} heel`, calibration),
  ];
  return {
    landmarks,
    hands: { left: hand(91, 'left'), right: hand(112, 'right') },
    feet: { left: foot(17, 'left'), right: foot(20, 'right') },
  };
}

/** RTMPose-m (17 keypoints) to the 33-point layout. Landmarks it cannot give stay missing, never guessed. */
export function mapCoco17(points: Keypoint[], model: 'rtmpose-m' = 'rtmpose-m', calibration: ScoreCalibration = calibrationFor(model)): Landmark[] {
  if (points.length !== COCO_COUNT) throw new Error(`expected ${COCO_COUNT} keypoints, got ${points.length}`);
  const out: Landmark[] = Array.from({ length: 33 }, missing);
  for (const { slot, coco } of LAYOUT33_FROM_COCO17) {
    const p = points[coco];
    if (p.score > 0) out[slot] = { x: p.x, y: p.y, visibility: scoreToVisibility(p.score, calibration) };
  }
  return out;
}
