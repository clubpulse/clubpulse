import {
  LAYOUT33_FROM_COCO17, LAYOUT33_FROM_RTMW, MODEL_INPUT, WHOLEBODY_COUNT, decodeSimcc, keypointsToFrame, mapCoco17,
  mapWholeBody, modelBox, cropSource, scoreToVisibility, toTensor, calibrationFor, SCORE_CALIBRATION, DEFAULT_POSE_MODEL,
  UNVERIFIED_INPUT, type Keypoint, type ScoreCalibration,
} from '@/lib/analysis/rtmw-decode';
import { L } from '@/lib/analysis/pose-metrics';

const input = MODEL_INPUT['rtmw-l'];

/** SimCC rows with one clear peak per keypoint, at the given input-pixel positions */
function simcc(points: { x: number; y: number; v: number }[], size = input, split = 2) {
  const wx = size.width * split, hy = size.height * split;
  const sx = new Float32Array(points.length * wx), sy = new Float32Array(points.length * hy);
  points.forEach((p, k) => {
    sx[k * wx + Math.round(p.x * split)] = p.v;
    sy[k * hy + Math.round(p.y * split)] = p.v;
  });
  return { sx, sy };
}

describe('crop geometry', () => {
  it('pads the box 25% and widens it to the model ratio without moving its centre', () => {
    const body = { x: 100, y: 200, w: 100, h: 300 };
    const box = modelBox(body, input);
    expect(box.cx).toBe(150);
    expect(box.cy).toBe(350);
    expect(box.h).toBeCloseTo(375);
    expect(box.w / box.h).toBeCloseTo(input.width / input.height);
  });

  it('heightens the box for a wide body instead of cutting it', () => {
    const box = modelBox({ x: 0, y: 0, w: 400, h: 100 }, input);
    expect(box.w).toBeCloseTo(500);
    expect(box.h).toBeCloseTo(500 / (input.width / input.height));
  });

  it('gives the source rectangle for a canvas draw, which can run past the frame edge', () => {
    const src = cropSource(modelBox({ x: 0, y: 0, w: 60, h: 160 }, input));
    expect(src.sx).toBeLessThan(0);
    expect(src.sw / src.sh).toBeCloseTo(input.width / input.height);
  });
});

describe('tensor', () => {
  it('normalises into channel-first planes', () => {
    const size = { width: 2, height: 1 };
    const rgba = [123.675, 116.28, 103.53, 255, 123.675 + 58.395, 116.28 + 57.12, 103.53 + 57.375, 255];
    const t = toTensor(rgba, size);
    expect(Array.from(t).map((v) => Math.round(v * 1000) / 1000)).toEqual([0, 1, 0, 1, 0, 1]);
  });

  it('swaps the first and third channel for bgr', () => {
    const size = { width: 1, height: 1 };
    const rgb = toTensor([200, 100, 50, 255], size, 'rgb');
    const bgr = toTensor([50, 100, 200, 255], size, 'bgr');
    expect(Array.from(bgr)).toEqual(Array.from(rgb));
  });

  it('refuses an image smaller than the input', () => {
    expect(() => toTensor(new Uint8ClampedArray(8), input)).toThrow();
  });
});

describe('SimCC decoding', () => {
  it('finds the peak of each row and halves the bin index back to pixels', () => {
    const { sx, sy } = simcc([{ x: 100, y: 200, v: 0.9 }, { x: 10.5, y: 30.5, v: 0.4 }]);
    const [a, b] = decodeSimcc(sx, sy, 2, input);
    expect(a).toEqual({ x: 100, y: 200, score: Math.fround(0.9) });
    expect(b.x).toBeCloseTo(10.5);
    expect(b.y).toBeCloseTo(30.5);
  });

  it('scores a keypoint by the weaker of its two peaks', () => {
    const wx = input.width * 2, hy = input.height * 2;
    const sx = new Float32Array(wx), sy = new Float32Array(hy);
    sx[20] = 0.9;
    sy[40] = 0.3;
    expect(decodeSimcc(sx, sy, 1, input)[0].score).toBeCloseTo(0.3);
  });

  it('marks a keypoint with no signal as not found', () => {
    const { sx, sy } = simcc([{ x: 5, y: 5, v: 0 }]);
    expect(decodeSimcc(sx, sy, 1, input)[0]).toEqual({ x: -1, y: -1, score: 0 });
  });

  it('rejects an output that is too short', () => {
    expect(() => decodeSimcc(new Float32Array(10), new Float32Array(10), 1, input)).toThrow();
  });
});

describe('back to the full frame', () => {
  const portrait = { width: 800, height: 1422 };

  it('maps the crop centre to the box centre and keeps portrait pixels right', () => {
    const box = modelBox({ x: 300, y: 900, w: 100, h: 330 }, input);
    const [mid, topLeft] = keypointsToFrame(
      [{ x: input.width / 2, y: input.height / 2, score: 1 }, { x: 0, y: 0, score: 1 }], box, input, portrait);
    expect(mid.x).toBeCloseTo(350 / 800);
    expect(mid.y).toBeCloseTo(1065 / 1422);
    expect(topLeft.x).toBeCloseTo((box.cx - box.w / 2) / 800);
    expect(topLeft.y).toBeCloseTo((box.cy - box.h / 2) / 1422);
  });

  it('round trips a pixel through the crop and back', () => {
    const body = { x: 300, y: 900, w: 100, h: 330 };
    const box = modelBox(body, input);
    const src = cropSource(box);
    const framePoint = { x: 340, y: 1000 };
    const inPx = { x: ((framePoint.x - src.sx) / src.sw) * input.width, y: ((framePoint.y - src.sy) / src.sh) * input.height, score: 1 };
    const back = keypointsToFrame([inPx], box, input, portrait)[0];
    expect(back.x * 800).toBeCloseTo(framePoint.x);
    expect(back.y * 1422).toBeCloseTo(framePoint.y);
  });

  it('leaves a missing keypoint missing', () => {
    const box = modelBox({ x: 0, y: 0, w: 50, h: 100 }, input);
    expect(keypointsToFrame([{ x: -1, y: -1, score: 0 }], box, input, portrait)[0].score).toBe(0);
  });
});

const CAL: ScoreCalibration = { midpoint: 3.0, slope: 2.5, provisional: true };

describe('score to visibility', () => {
  it('does not saturate raw SimCC scores: a score of 0.64 is nearly invisible, not 1', () => {
    expect(scoreToVisibility(0.64, CAL)).toBeLessThan(0.01);
    // RTMPose-m raw scores sit around 0.5 to 0.75, and must spread across 0..1 too
    const pose = calibrationFor('rtmpose-m');
    expect(scoreToVisibility(0.494, pose)).toBeLessThan(0.35);
    expect(scoreToVisibility(0.538, pose)).toBeCloseTo(0.5, 1);
    expect(scoreToVisibility(0.746, pose)).toBeGreaterThan(0.9);
    expect(scoreToVisibility(3.0, CAL)).toBeCloseTo(0.5);
    expect(scoreToVisibility(3.5, CAL)).toBeGreaterThan(0.75);
    expect(scoreToVisibility(5.73, CAL)).toBeGreaterThan(0.99);
  });

  it('gives 0 for a missing or invalid score', () => {
    expect(scoreToVisibility(0, CAL)).toBe(0);
    expect(scoreToVisibility(NaN, CAL)).toBe(0);
  });

  it('keeps both fitted calibrations, marked provisional, on the same slope rule', () => {
    expect(calibrationFor('rtmw-l')).toEqual({ midpoint: 3.0, slope: 2.5, provisional: true });
    expect(calibrationFor('rtmpose-m')).toEqual({ midpoint: 0.54, slope: 18, provisional: true });
    // slope = ln(81) / (p90 - p10)
    expect(Math.log(81) / (0.746 - 0.494)).toBeCloseTo(17.4, 1);
  });

  it('throws for a model with no fitted calibration instead of guessing', () => {
    expect(() => calibrationFor('rtmw-m')).toThrow(/no score calibration/);
    expect(Object.keys(SCORE_CALIBRATION).sort()).toEqual(['rtmpose-m', 'rtmw-l']);
  });

  it('defaults to RTMPose-m and marks rtmw-m as unverified', () => {
    expect(DEFAULT_POSE_MODEL).toBe('rtmpose-m');
    expect(MODEL_INPUT['rtmpose-m']).toEqual({ width: 192, height: 256 });
    expect(MODEL_INPUT['rtmw-l']).toEqual({ width: 288, height: 384 });
    expect(UNVERIFIED_INPUT).toEqual(['rtmw-m']);
  });
});

describe('133 to 33 mapping table', () => {
  it('covers every landmark of the 33-point layout once, in order, from a valid RTMW index', () => {
    expect(LAYOUT33_FROM_RTMW.map((r) => r.slot)).toEqual(Array.from({ length: 33 }, (_, i) => i));
    for (const row of LAYOUT33_FROM_RTMW) {
      expect(row.rtmw).toBeGreaterThanOrEqual(0);
      expect(row.rtmw).toBeLessThan(WHOLEBODY_COUNT);
    }
  });

  it('feeds every landmark the analysis reads straight from the body and foot points, never an approximation', () => {
    const read = [L.nose, L.lShoulder, L.rShoulder, L.lElbow, L.rElbow, L.lWrist, L.rWrist, L.lHip, L.rHip, L.lKnee, L.rKnee, L.lAnkle, L.rAnkle, 29, 30, 31, 32];
    for (const slot of read) {
      const row = LAYOUT33_FROM_RTMW[slot];
      expect(row.approx).toBeUndefined();
      expect(row.rtmw).toBeLessThan(23);
    }
  });

  it('keeps left and right on the player\'s own sides', () => {
    const byName = (n: string) => LAYOUT33_FROM_RTMW.find((r) => r.name === n)!.rtmw;
    expect(byName('left shoulder')).toBe(5);
    expect(byName('right shoulder')).toBe(6);
    expect(byName('left ankle')).toBe(15);
    expect(byName('right ankle')).toBe(16);
    expect(byName('left heel')).toBe(19);
    expect(byName('right heel')).toBe(22);
    expect(byName('left foot index')).toBe(17);
    expect(byName('right foot index')).toBe(20);
    expect(byName('left pinky')).toBeGreaterThanOrEqual(91);
    expect(byName('left pinky')).toBeLessThan(112);
    expect(byName('right pinky')).toBeGreaterThanOrEqual(112);
  });

  it('puts each landmark at its own source point', () => {
    const points: Keypoint[] = Array.from({ length: WHOLEBODY_COUNT }, (_, i) => ({ x: i / 200, y: 0.5, score: 4 }));
    const { landmarks } = mapWholeBody(points);
    expect(landmarks).toHaveLength(33);
    for (const row of LAYOUT33_FROM_RTMW) expect(landmarks[row.slot].x).toBeCloseTo(row.rtmw / 200);
    expect(landmarks[L.lAnkle].visibility).toBeCloseTo(scoreToVisibility(4, CAL));
  });

  it('leaves z unset, because RTMW has no depth', () => {
    const points: Keypoint[] = Array.from({ length: WHOLEBODY_COUNT }, () => ({ x: 0.5, y: 0.5, score: 4 }));
    expect(mapWholeBody(points).landmarks.every((p) => p.z === undefined)).toBe(true);
  });

  it('marks a missing keypoint with visibility 0 instead of a guess', () => {
    const points: Keypoint[] = Array.from({ length: WHOLEBODY_COUNT }, () => ({ x: 0.5, y: 0.5, score: 4 }));
    points[15] = { x: 0, y: 0, score: 0 };
    expect(mapWholeBody(points).landmarks[L.lAnkle].visibility).toBe(0);
  });

  it('keeps the hand and foot points, labelled', () => {
    const points: Keypoint[] = Array.from({ length: WHOLEBODY_COUNT }, (_, i) => ({ x: i / 200, y: 0.1, score: 4 }));
    const { hands, feet } = mapWholeBody(points);
    expect(hands.left).toHaveLength(21);
    expect(hands.right).toHaveLength(21);
    expect(hands.left[0].label).toBe('left hand wrist');
    expect(hands.right[20].label).toBe('right hand pinky tip');
    expect(hands.right[0].x).toBeCloseTo(112 / 200);
    expect(feet.left.map((f) => f.label)).toEqual(['left big toe', 'left small toe', 'left heel']);
    expect(feet.right[2].x).toBeCloseTo(22 / 200);
    // hand and foot visibilities are calibrated too, so they do not saturate at 1
    expect(hands.left[0].visibility).toBeCloseTo(scoreToVisibility(4, CAL));
    const weak = mapWholeBody(points.map((p) => ({ ...p, score: 1 })));
    expect(weak.hands.left[5].visibility).toBeLessThan(0.01);
    expect(weak.feet.left[2].visibility).toBeLessThan(0.01);
  });

  it('rejects a keypoint list of the wrong length', () => {
    expect(() => mapWholeBody([])).toThrow();
    expect(() => mapCoco17([])).toThrow();
  });
});

describe('RTMPose-m (17 keypoints)', () => {
  it('fills only what the 17 points can give and leaves feet, hands and face detail missing', () => {
    const points: Keypoint[] = Array.from({ length: 17 }, (_, i) => ({ x: i / 20, y: 0.4, score: 0.8 }));
    // the rtmpose-m calibration is used by default
    const lm = mapCoco17(points);
    expect(lm).toHaveLength(33);
    expect(lm[L.lAnkle].x).toBeCloseTo(15 / 20);
    expect(lm[L.rShoulder].x).toBeCloseTo(6 / 20);
    for (const missing of [1, 3, 9, 10, 17, 18, 29, 30, 31, 32]) expect(lm[missing].visibility).toBe(0);
    expect(LAYOUT33_FROM_COCO17.length).toBe(17);
  });
});

describe('shot-type picker icons', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { hasGlyph } = require('@/components/icons/Glyph');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { SHOT_TYPE_LABELS } = require('@/lib/analysis/pose-metrics');
  it('has an animated vector icon for every shot type and for Auto, so no emoji is shown', () => {
    for (const label of ['sparkles Auto', ...Object.values(SHOT_TYPE_LABELS)] as string[]) expect(hasGlyph(label.split(' ')[0])).toBe(true);
  });
});
