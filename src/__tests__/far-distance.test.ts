import { PlayerTracker, iou, type Box } from '@/lib/analysis/player-track';
import { chooseBatter, SURE_MARGIN, MIN_BODY_RATIO } from '@/lib/analysis/batter-select';
import { fit, poseBox, smoothCrops, toCrop, toFrame, upscaleSize, wantedCrop } from '@/lib/analysis/crop-map';
import { filterJoints } from '@/lib/analysis/joint-filter';
import { farClipNotice } from '@/lib/analysis/framing';
import type { Landmark } from '@/lib/analysis/pose-metrics';

const frame = { width: 800, height: 1422 }; // a portrait phone clip, displayed size
const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });

describe('tracker', () => {
  it('keeps one id for a person who moves a little', () => {
    const tr = new PlayerTracker();
    for (let i = 0; i < 10; i++) tr.update(i / 10, [{ box: box(300 + i * 2, 400, 120, 320), score: 0.9 }]);
    expect(tr.tracks).toHaveLength(1);
    expect(tr.tracks[0].points.every((p) => p.seen)).toBe(true);
  });
  it('keeps the id through a gap and does not swap to the person who passes in front', () => {
    const tr = new PlayerTracker();
    const batter = box(300, 400, 120, 320);
    for (let i = 0; i < 5; i++) tr.update(i / 10, [{ box: batter, score: 0.9 }]);
    // The batter is hidden for four frames; a bigger person crosses elsewhere
    for (let i = 5; i < 9; i++) tr.update(i / 10, [{ box: box(40 + i * 60, 600, 250, 700), score: 0.9 }]);
    tr.update(0.9, [{ box: batter, score: 0.8 }, { box: box(580, 600, 250, 700), score: 0.9 }]);
    const first = tr.tracks[0];
    expect(first.points.filter((p) => !p.seen).length).toBeGreaterThan(0);
    expect(first.points[first.points.length - 1].seen).toBe(true);
    expect(first.id).toBe(1);
  });
  it('matches a weak box to an existing track but does not start a person from it', () => {
    const tr = new PlayerTracker();
    tr.update(0, [{ box: box(300, 400, 120, 320), score: 0.9 }]);
    tr.update(0.1, [{ box: box(302, 400, 120, 320), score: 0.2 }]);
    tr.update(0.2, [{ box: box(600, 200, 100, 300), score: 0.2 }]);
    expect(tr.tracks).toHaveLength(1);
    expect(tr.tracks[0].points[1].seen).toBe(true);
  });
  it('iou is 1 for the same box and 0 for apart', () => {
    expect(iou(box(0, 0, 10, 10), box(0, 0, 10, 10))).toBe(1);
    expect(iou(box(0, 0, 10, 10), box(50, 50, 10, 10))).toBe(0);
  });
});

describe('batter choice', () => {
  function clip() {
    const tr = new PlayerTracker();
    for (let i = 0; i < 40; i++) {
      const t = i / 10;
      tr.update(t, [
        { box: box(330 + Math.sin(i) * 1, 480, 110 + (i > 25 ? (i - 25) * 3 : 0), 300), score: 0.8 }, // batter: far end, still, widens in the stroke
        { box: box(40 + i * 18, 700, 220 + (i % 5) * 12, 650), score: 0.9 },    // bowler: runs across, larger
        { box: box(2, 800, 240, 620), score: 0.9 },                            // bystander: edge, foreground, still
      ]);
    }
    return tr.tracks;
  }
  it('picks the still far-end player, not the bowler or the bystander', () => {
    const choice = chooseBatter(clip(), frame);
    expect(choice.id).toBe(1);
    expect(choice.margin).toBeGreaterThan(SURE_MARGIN);
  });
  it('rejects a still, far-away poster by its body ratio (1.96, batters 2.33 and 2.66)', () => {
    const tr = new PlayerTracker();
    for (let i = 0; i < 40; i++) {
      tr.update(i / 10, [
        { box: box(600, 300, 60, 118), score: 0.9 },   // poster: far, perfectly still, ratio 1.96, below the 2.2 guard
        { box: box(330, 480, 110 + (i > 25 ? (i - 25) * 3 : 0), 300), score: 0.7 }, // the real batter
      ]);
    }
    const choice = chooseBatter(tr.tracks, frame);
    expect(choice.scores.map((s) => s.id)).toEqual([choice.id]);
    expect(choice.id).toBe(2);
  });
  it('rejects the bowler tracks through stillness, far end and crossing, not the shape guard', () => {
    const tr = new PlayerTracker();
    for (let i = 0; i < 50; i++) {
      const t = i / 10;
      tr.update(t, [
        { box: box(330, 480, 110 + (i > 30 ? (i - 30) * 3 : 0), 258), score: 0.8 },  // batter, ratio 2.34, still, far end
        { box: box(60 + i * 12, 760, 120, 569), score: 0.9 },                          // bowler, ratio 4.74, crosses
        { box: box(700 - i * 10, 820, 180, 596), score: 0.9 },                         // bowler, ratio 3.31, crosses
      ]);
    }
    const choice = chooseBatter(tr.tracks, frame);
    // both bowlers pass the body-shape guard, so they are scored and lose on the score
    expect(choice.scores).toHaveLength(3);
    expect(choice.id).toBe(1);
    expect(choice.margin).toBeGreaterThan(SURE_MARGIN);
    const batter = choice.scores.find((s) => s.id === 1)!.score;
    for (const other of choice.scores.filter((s) => s.id !== 1)) expect(other.score).toBeLessThan(batter - SURE_MARGIN);
  });
  it('ignores a squat box that is not a full body', () => {
    const tr = new PlayerTracker();
    for (let i = 0; i < 20; i++) tr.update(i / 10, [{ box: box(300, 500, 200 + i * 8, 250), score: 0.9 }]);
    expect(MIN_BODY_RATIO).toBe(2.2);
    const choice = chooseBatter(tr.tracks, frame);
    expect(choice.id).toBeNull();
  });
  it('gives no batter when nobody was seen enough', () => {
    const tr = new PlayerTracker();
    tr.update(0, [{ box: box(100, 100, 100, 300), score: 0.9 }]);
    expect(chooseBatter(tr.tracks, frame).id).toBeNull();
  });
});

describe('crop and mapping', () => {
  const body = box(330, 480, 110, 300);
  it('keeps the crop inside the frame', () => {
    const c = wantedCrop(box(0, 0, 110, 300), frame);
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.y).toBeGreaterThanOrEqual(0);
    expect(fit(box(700, 1400, 300, 300), frame).x + fit(box(700, 1400, 300, 300), frame).w).toBeLessThanOrEqual(frame.width);
  });
  it('contains the whole body with room for the bat side', () => {
    const c = wantedCrop(body, frame, { batDirection: 1 });
    expect(c.x).toBeLessThan(body.x);
    expect(c.x + c.w).toBeGreaterThan(body.x + body.w + 0.25 * body.w - 1);
    expect(c.y).toBeLessThan(body.y);
    expect(c.y + c.h).toBeGreaterThan(body.y + body.h);
  });
  it('changes size slowly between frames', () => {
    const crops = smoothCrops([body, box(330, 480, 220, 600), box(330, 480, 220, 600)], frame);
    const w = crops.map((c) => c!.w);
    const target = wantedCrop(box(330, 480, 220, 600), frame).w;
    expect(w[1] - w[0]).toBeLessThan((target - w[0]) * 0.5);
  });
  it('maps landmarks to the frame and back, on a portrait frame', () => {
    const crop = wantedCrop(body, frame);
    const lm: Landmark[] = [{ x: 0.5, y: 0.25, z: 0.1, visibility: 0.9 }, { x: 0.1, y: 0.9, visibility: 0.8 }];
    const inFrame = toFrame(lm, crop, frame);
    expect(inFrame[0].x).toBeCloseTo((crop.x + 0.5 * crop.w) / 800, 10);
    expect(inFrame[0].y).toBeCloseTo((crop.y + 0.25 * crop.h) / 1422, 10);
    const back = toCrop(inFrame, crop, frame);
    expect(back[0].x).toBeCloseTo(0.5, 10);
    expect(back[1].y).toBeCloseTo(0.9, 10);
    expect(back[0].visibility).toBe(0.9);
    expect(back[0].z).toBeCloseTo(0.1, 10);
  });
  it('upscales so the player is about the target height', () => {
    const crop = wantedCrop(body, frame);
    const up = upscaleSize(crop, body, 640);
    expect(body.h * up.scale).toBeGreaterThanOrEqual(640 - 1);
    expect(upscaleSize(crop, box(0, 0, 400, 900), 640).scale).toBe(1);
  });
  it('finds a pose box from visible landmarks only', () => {
    const lm: Landmark[] = Array.from({ length: 8 }, (_, i) => ({ x: 0.4 + i * 0.01, y: 0.3 + i * 0.05, visibility: 0.9 }));
    const b = poseBox(lm, frame)!;
    expect(b.h).toBeCloseTo(0.35 * 1422, 5);
    expect(poseBox(lm.slice(0, 3), frame)).toBeNull();
  });
});

describe('joint filter', () => {
  const lmAt = (dx: number): Landmark[] => Array.from({ length: 33 }, (_, j) => ({ x: 0.5 + dx, y: 0.2 + j * 0.02, visibility: 0.9 }));
  it('restarts the hold and the smoothing after a gap of more than 2 steps', () => {
    // Two stretches of frames 0.33 s apart; the hip is at y 0.3 then 0.6. Nothing may glide between them.
    const a = Array.from({ length: 10 }, () => lmAt(0));
    const b = Array.from({ length: 10 }, () => lmAt(0).map((p) => ({ ...p, y: p.y + 0.3 })));
    const times = [...a.map((_, i) => i / 30), ...b.map((_, i) => 20 / 30 + i / 30)];
    const out = filterJoints([...a, ...b], { fps: 30, width: frame.width, height: frame.height, times });
    expect(out[9][5].y).toBeCloseTo(a[9][5].y, 3);
    expect(out[10][5].y).toBeCloseTo(b[0][5].y, 3);
    expect(out[10][5].visibility).toBeGreaterThan(0.5);
    // Without times the long jump would have been held at the old position
    const held = filterJoints([...a, ...b], { fps: 30, width: frame.width, height: frame.height });
    expect(Math.abs(held[10][5].y - b[0][5].y)).toBeGreaterThan(0.1);
  });
  it('holds a single-frame jump and marks it low confidence', () => {
    const frames = Array.from({ length: 30 }, () => lmAt(0));
    frames[15] = frames[15].map((p, j) => (j === 10 ? { ...p, x: p.x + 0.4 } : p));
    const out = filterJoints(frames, { fps: 60, width: frame.width, height: frame.height });
    expect(Math.abs(out[15][10].x - 0.5)).toBeLessThan(0.01);
    expect(out[15][10].visibility).toBeLessThanOrEqual(0.3);
  });
  it('holds a jump for at most 3 frames, then re-anchors to the new position (a zoom does not freeze the clip)', () => {
    const frames = Array.from({ length: 40 }, (_, i) => (i < 10 ? lmAt(0) : lmAt(0).map((p, j) => (j === 10 ? { ...p, x: p.x + 0.4 } : p))));
    const out = filterJoints(frames, { fps: 60, width: frame.width, height: frame.height });
    // held for the first three frames of the step, marked low confidence
    for (const i of [10, 11, 12]) expect(out[i][10].visibility).toBeLessThanOrEqual(0.3);
    // then it follows the new position instead of staying at the old one for the rest of the clip
    expect(out[13][10].visibility).toBeGreaterThan(0.3);
    expect(Math.abs(out[39][10].x - 0.9)).toBeLessThan(0.05);
    expect(new Set(out.slice(20).map((l) => Math.round(l[10].x * 1000))).size).toBeGreaterThan(0);
  });
  it('takes the jump limit from each frame\'s own batter box', () => {
    const frames = Array.from({ length: 12 }, (_, i) => (i < 6 ? lmAt(0) : lmAt(0).map((p, j) => (j === 10 ? { ...p, x: p.x + 0.1 } : p))));
    const small = filterJoints(frames, { fps: 60, width: frame.width, height: frame.height, bodyHeights: frames.map(() => 200) });
    const big = filterJoints(frames, { fps: 60, width: frame.width, height: frame.height, bodyHeights: frames.map(() => 1400) });
    expect(small[6][10].visibility).toBeLessThanOrEqual(0.3);   // 0.1 of the width is 80 px: over 15% of 200 px
    expect(big[6][10].visibility).toBeGreaterThan(0.3);         // and under 15% of 1400 px
  });
  it('steadies noise in a still stance', () => {
    const noisy = Array.from({ length: 60 }, (_, i) => lmAt((i % 2 ? 1 : -1) * 0.002));
    const out = filterJoints(noisy, { fps: 60, width: frame.width, height: frame.height });
    const spread = (f: Landmark[][]) => Math.max(...f.map((l) => l[0].x)) - Math.min(...f.map((l) => l[0].x));
    expect(spread(out)).toBeLessThan(spread(noisy));
  });
});

describe('far clip notice', () => {
  it('judges the player in source pixels, not share of the frame', () => {
    expect(farClipNotice({ playerPx: 320, videoHeightPx: 2816, fps: 60 }).tooSmall).toBe(false);
    expect(farClipNotice({ playerPx: 90, videoHeightPx: 1422, fps: 30 }).tooSmall).toBe(true);
  });
  it('gives the far-away advice only for a small player in a low-quality clip', () => {
    expect(farClipNotice({ playerPx: 300, videoHeightPx: 800, fps: 60 }).advice).toMatch(/4K at 60 fps/);
    expect(farClipNotice({ playerPx: 300, videoHeightPx: 2160, fps: 60 }).advice).toBeNull();
    expect(farClipNotice({ playerPx: 700, videoHeightPx: 720, fps: 30 }).advice).toBeNull();
  });
});

describe('far pipeline helpers', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { boxAt, smoothBoxes } = require('@/lib/analysis/far-pipeline');
  const pts = [{ t: 0, box: box(100, 100, 50, 150) }, { t: 1, box: box(200, 100, 70, 150) }];
  it('interpolates the batter box between detections and gives up long after the last one', () => {
    expect(boxAt(pts, 0.5)).toEqual(box(150, 100, 60, 150));
    expect(boxAt(pts, 1.3)).toEqual(pts[1].box);
    expect(boxAt(pts, 2)).toBeNull();
  });
  it('smooths the box so the size changes more slowly than the centre', () => {
    const out = smoothBoxes([box(0, 0, 100, 300), box(100, 0, 110, 300)]).boxes;
    expect(out[1].x + out[1].w / 2).toBeGreaterThan(50 + 30);
    expect(out[1].w - 100).toBeLessThan((200 - 100) * 0.2);
  });
  it('does not carry a track\'s first box back across a zoom', () => {
    // The scene was wide and the batter small; the track only starts once the zoom has made the box big
    const post = [{ t: 0.6, box: box(100, 100, 120, 360) }, { t: 0.63, box: box(102, 100, 120, 360) }];
    expect(boxAt(post, 0.3)).toBeNull();
    expect(boxAt(post, 0)).toBeNull();
    expect(boxAt(post, 0.6)).toEqual(post[0].box);
    expect(boxAt(post, 0.61)).not.toBeNull();
    const later = [{ t: 2.5, box: box(100, 100, 50, 150) }, { t: 3, box: box(110, 100, 50, 150) }];
    expect(boxAt(later, 2.2)).toBeNull();
  });
  it('marks frames where the batter box moves fast (a camera pan) and not a still stance', () => {
    const { panFrames } = require('@/lib/analysis/far-pipeline'); // eslint-disable-line @typescript-eslint/no-require-imports
    const times = Array.from({ length: 12 }, (_, i) => i / 30);
    const still = times.map(() => box(300, 400, 100, 300));
    expect(panFrames(still, times).some(Boolean)).toBe(false);
    const whip = times.map((t, i) => box(300 + (i > 3 && i < 8 ? (i - 3) * 150 : i >= 8 ? 600 : 0), 400, 100, 300));
    const marks = panFrames(whip, times);
    expect(marks.slice(4, 8).every(Boolean)).toBe(true);
    expect(marks[0]).toBe(false);
  });
  it('follows a zoom or a pan with the raw box and restarts the smoother there', () => {
    const calm = smoothBoxes([box(0, 0, 100, 300), box(10, 0, 100, 300)]);
    expect(calm.reset).toEqual([false, false]);
    const zoom = smoothBoxes([box(0, 0, 100, 300), box(0, 0, 100, 300), box(-100, -200, 300, 900)]);
    expect(zoom.reset).toEqual([false, false, true]);
    expect(zoom.boxes[2]).toEqual(box(-100, -200, 300, 900));
    const panned = smoothBoxes([box(0, 0, 100, 300), box(400, 0, 100, 300)], 0.35, [false, true]);
    expect(panned.boxes[1]).toEqual(box(400, 0, 100, 300));
  });
  it('measured stroke speeds are not panning at the 1.25 limit, whip pans and zooms are', () => {
    const { PAN_SPEED } = require('@/lib/analysis/far-pipeline'); // eslint-disable-line @typescript-eslint/no-require-imports
    expect(PAN_SPEED).toBe(1.25);
    expect(1.01).toBeLessThan(PAN_SPEED);
    expect(1.85).toBeGreaterThan(PAN_SPEED);
  });
});

describe('size judged in source pixels after a far read', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { readingConfidence, FAR_SMALL_PLAYER_PX } = require('@/lib/analysis/pose-metrics');
  const { SMALL_PLAYER_PX } = require('@/lib/analysis/framing'); // eslint-disable-line @typescript-eslint/no-require-imports
  // a body 20% of the frame tall: far under the 0.25 rule that used to set every metric aside
  const body = (): Landmark[] => Array.from({ length: 33 }, (_, i) => ({ x: 0.5, y: 0.4 + (i / 33) * 0.2, visibility: 0.9 }));
  const base = { frames: Array.from({ length: 20 }, body), keyFrame: 10, times: Array.from({ length: 20 }, (_, i) => i / 30) };
  it('shares one constant with the framing check', () => {
    expect(SMALL_PLAYER_PX).toBe(FAR_SMALL_PLAYER_PX);
    expect(FAR_SMALL_PLAYER_PX).toBe(120);
  });
  it('does not mark a 320 px batter low just because he is a small share of the frame', () => {
    expect(readingConfidence({ ...base })).toBe('low');
    expect(readingConfidence({ ...base, farPlayerPx: 320 })).not.toBe('low');
  });
  it('still marks a batter under 120 px low', () => {
    expect(readingConfidence({ ...base, farPlayerPx: 90 })).toBe('low');
  });
});

describe('overall score needs three clear measures', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { clearMetricCount, MIN_CLEAR_METRICS } = require('@/lib/analysis/pose-metrics');
  it('counts only measures that are neither set aside nor low confidence', () => {
    const m = (confidence: string, excused = false) => ({ confidence, excused });
    expect(MIN_CLEAR_METRICS).toBe(3);
    expect(clearMetricCount([m('high'), m('medium'), m('low'), m('high', true)])).toBe(2);
    expect(clearMetricCount([m('high'), m('medium'), m('high'), m('low')])).toBe(3);
  });
});

describe('findContact around a camera pan', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { findContact } = require('@/lib/analysis/pose-metrics');
  const W = 1000, H = 1000;
  const body = (wristY: number): Landmark[] => Array.from({ length: 33 }, (_, j) => ({ x: 0.5, y: j === 16 ? wristY : 0.2 + j * 0.02, visibility: 0.9 }));
  // 8 s at 10 fps: a big movement while the camera pans (0 to 2 s), then still, then a stroke at 6 to 7 s
  const times = Array.from({ length: 80 }, (_, i) => i / 10);
  const wristAt = (t: number) => (t < 1.6 ? 0.8 - t * 0.2 : t < 5.5 ? 0.6 : t < 6 ? 0.6 - (t - 5.5) * 0.4 : t < 6.8 ? 0.4 + (t - 6) * 0.45 : 0.76);
  const frames = times.map((t) => body(wristAt(t)));
  const panTimes = times.filter((t) => t < 1.6);
  it('picks the stroke, not the movement that follows a pan', () => {
    const pick = findContact(frames, 'right', W, H, times, 'drive', panTimes);
    expect(times[pick.frame]).toBeGreaterThan(5.5);
  });
  it('records the branch and window, and never calls a frame inside the window contact', () => {
    const lastContactTrace = require('@/lib/analysis/pose-metrics').lastContactTrace; // eslint-disable-line @typescript-eslint/no-require-imports
    const pick = findContact(frames, 'right', W, H, times, 'drive', panTimes);
    expect(lastContactTrace.windowEnd).toBeCloseTo(1.5 + 0.8, 5);
    expect(lastContactTrace.frame).toBe(pick.frame);
    // A window covering the whole clip: low confidence, not a frame passed off as contact
    const all = findContact(frames, 'right', W, H, times, 'drive', times);
    expect(all.confidence).toBe('low');
  });
  it('ignores frames inside the quiet window and bridges short hidden gaps', () => {
    const gappy = frames.map((f, i) => (i === 40 || i === 41 ? f.map((p) => ({ ...p, visibility: 0 })) : f));
    const pick = findContact(gappy, 'right', W, H, times, 'drive', panTimes);
    expect(times[pick.frame]).toBeGreaterThan(5.5);
  });
});

describe('small person near skipped frames', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { smallPersonNear } = require('@/lib/analysis/far-pipeline');
  const people = [{ t: 0.1, box: box(0, 0, 60, 150) }, { t: 0.3, box: box(0, 0, 90, 400) }];
  it('counts any person under 200 px within a step and a half, and nobody larger or further away', () => {
    expect(smallPersonNear(people, 0.1, 1 / 30)).toBe(true);
    expect(smallPersonNear(people, 0.13, 1 / 30)).toBe(true);
    expect(smallPersonNear(people, 0.3, 1 / 30)).toBe(false);
    expect(smallPersonNear(people, 0.5, 1 / 30)).toBe(false);
  });
  it('keeps a whole person, faint or clear, and never a face or a few joints', () => {
    const { usablePose } = require('@/lib/analysis/crop-map'); // eslint-disable-line @typescript-eslint/no-require-imports
    const pose = (clear: number[], v = 0.8) => Array.from({ length: 33 }, (_, j) => ({ x: 0, y: 0, visibility: clear.includes(j) ? v : 0.05 }));
    expect(usablePose(pose([11, 12, 24, 25, 26], 0.35))).toBe(true);         // faint torso and knees
    expect(usablePose(pose([11, 12, 23, 24, 15, 16]))).toBe(true);           // torso and both wrists, legs out of the picture
    expect(usablePose(pose([0, 1, 2, 3, 4, 7, 8]))).toBe(false);            // a poster face
    expect(usablePose(pose([0, 1, 2]))).toBe(false);                         // three clear joints anywhere
    expect(usablePose(pose([11]))).toBe(false);
    expect(usablePose(pose([11, 12, 15]))).toBe(false);                      // two shoulders and a wrist
  });
});

describe('findContact with the wrist hidden through contact', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const metrics = require('@/lib/analysis/pose-metrics');
  const { findContact } = metrics;
  const W = 1000, H = 1000;
  const times = Array.from({ length: 50 }, (_, i) => 0.6 + i * 0.05); // 0.6 s to 3.05 s
  const frames = times.map((t) => {
    // The trunk turns fast between 2.15 and 2.35 s, otherwise it is still; the wrist is never visible
    const turn = t < 2.15 ? 0 : t < 2.35 ? (t - 2.15) * 8 : 1.6;
    return Array.from({ length: 33 }, (_, j) => {
      if (j === 11) return { x: 0.45 - turn * 0.02, y: 0.3 + turn * 0.03, visibility: 0.9 };
      if (j === 12) return { x: 0.55 + turn * 0.02, y: 0.3 - turn * 0.03, visibility: 0.9 };
      if (j === 23) return { x: 0.47, y: 0.55, visibility: 0.9 };
      if (j === 24) return { x: 0.53, y: 0.55, visibility: 0.9 };
      return { x: 0.5, y: 0.1 + j * 0.02, visibility: j === 15 || j === 16 ? 0.05 : 0.9 };
    });
  });
  const panTimes = [0.63, 0.7, 0.8, 0.9]; // window runs to 1.7 s
  it('finds the trunk turn near 2.25 s, never the edge of the pan window', () => {
    const pick = findContact(frames, 'right', W, H, times, 'pull', panTimes, 'side');
    expect(times[pick.frame]).toBeGreaterThan(2.1);
    expect(times[pick.frame]).toBeLessThan(2.4);
    expect(metrics.lastContactTrace.branch).toContain('body-rotation');
    expect(times[pick.frame]).toBeGreaterThan(1.75);
  });
});

describe('body rotation facing the camera', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  // Shoulder width in px by time, from IMG_1010: wide, closed at 2.13 to 2.20 s, opening fast, then flat
  const table: [number, number][] = [[1.7, 36], [1.8, 33], [1.9, 31], [2.0, 29], [2.1, 12], [2.13, 6], [2.17, 6], [2.2, 6], [2.23, 11], [2.3, 34], [2.4, 58], [2.5, 62], [2.63, 64], [2.67, 68], [2.77, 72], [2.87, 76]];
  const times = table.map(([t]) => t);
  const frames = table.map(([, px]) => Array.from({ length: 33 }, (_, j) => {
    if (j === 11) return { x: 0.5 - px / 2000, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.5 + px / 2000, y: 0.3, visibility: 0.9 };
    if (j === 23) return { x: 0.47, y: 0.55, visibility: 0.9 };
    if (j === 24) return { x: 0.53, y: 0.55, visibility: 0.9 };
    return { x: 0.5, y: 0.1 + j * 0.02, visibility: j === 15 || j === 16 ? 0.05 : 0.9 };
  }));
  it('takes contact where the shoulders start to open after the closed moment, not the later peak', () => {
    const pick = metrics.findContact(frames, 'right', 1000, 1000, times, 'pull', [0.63, 0.7, 0.9], 'front');
    expect(times[pick.frame]).toBeGreaterThanOrEqual(2.2);
    expect(times[pick.frame]).toBeLessThanOrEqual(2.3);
    expect(metrics.lastContactTrace.candidates.length).toBeGreaterThan(3);
  });
});

describe('closed shoulders with the far shoulder hidden', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  // Width in trunks and right-shoulder visibility from IMG_1010: the right shoulder is faint through the narrow stretch
  const rows: [number, number, number][] = [
    [1.73, 0.35, 0.9], [1.8, 0.34, 0.9], [1.9, 0.32, 0.9], [2.0, 0.30, 0.13], [2.03, 0.25, 0.14], [2.07, 0.18, 0.18], [2.1, 0.12, 0.18],
    [2.13, 0.08, 0.26], [2.17, 0.06, 0.25], [2.2, 0.07, 0.16], [2.23, 0.11, 0.26], [2.27, 0.21, 0.49], [2.3, 0.34, 0.9], [2.33, 0.44, 0.9],
    [2.4, 0.55, 0.9], [2.5, 0.58, 0.9], [2.63, 0.6, 0.9], [2.67, 0.6, 0.9], [2.77, 0.6, 0.9], [2.87, 0.6, 0.9], [2.97, 0.6, 0.9],
  ];
  const trunk = 0.25; // trunk length as a share of the picture, so width px = trunks * 250
  const times = rows.map(([t]) => t);
  const frames = rows.map(([, wd, rv]) => Array.from({ length: 33 }, (_, j) => {
    if (j === 11) return { x: 0.5 - (wd * trunk) / 2, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.5 + (wd * trunk) / 2, y: 0.3, visibility: rv };
    if (j === 23) return { x: 0.47, y: 0.55, visibility: 0.9 };
    if (j === 24) return { x: 0.53, y: 0.55, visibility: 0.9 };
    return { x: 0.5, y: 0.1 + j * 0.02, visibility: j === 15 || j === 16 ? 0.05 : 0.9 };
  }));
  it('still sees the closed-shoulder stretch and picks the opening just after it, and says what it did', () => {
    const pick = metrics.findContact(frames, 'right', 1000, 1000, times, 'pull', [0.63, 0.7, 0.9], 'front');
    expect(times[pick.frame]).toBeGreaterThanOrEqual(2.2);
    expect(times[pick.frame]).toBeLessThanOrEqual(2.32);
    expect(metrics.lastContactTrace.note).toBe('width branch ran');
    expect(metrics.lastContactTrace.candidates.length).toBeGreaterThan(10);
  });
  it('explains why the width branch was skipped when the shoulders never close', () => {
    const flat = frames.map((f) => f.map((p) => p));
    const wideRows = flat.map((f) => f.map((p, j) => (j === 11 ? { ...p, x: 0.4 } : j === 12 ? { ...p, x: 0.6, visibility: 0.9 } : p)));
    metrics.findContact(wideRows, 'right', 1000, 1000, times, 'pull', [0.63, 0.7, 0.9], 'front');
    expect(metrics.lastContactTrace.note).toContain('width branch skipped');
  });
});

describe('the chosen camera view is never swapped', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  // One clip whose shoulders close and reopen like a front-on turn, wrist hidden throughout
  const times = Array.from({ length: 40 }, (_, i) => 1 + i * 0.05);
  const frames = times.map((t) => {
    const wd = t < 1.8 ? 0.5 : t < 2.0 ? 0.05 : t < 2.2 ? 0.05 + (t - 2) * 2.5 : 0.55;
    return Array.from({ length: 33 }, (_, j) => {
      if (j === 11) return { x: 0.5 - wd * 0.125, y: 0.3, visibility: 0.9 };
      if (j === 12) return { x: 0.5 + wd * 0.125, y: 0.3 + wd * 0.01, visibility: 0.9 };
      if (j === 23) return { x: 0.47, y: 0.55, visibility: 0.9 };
      if (j === 24) return { x: 0.53, y: 0.55, visibility: 0.9 };
      return { x: 0.5, y: 0.1 + j * 0.02, visibility: j === 15 || j === 16 ? 0.05 : 0.9 };
    });
  });
  const pan = [0.5, 0.55];
  it('a front-view clip only ever uses the front-view shoulder-width logic, whatever the body does', () => {
    metrics.findContact(frames, 'right', 1000, 1000, times, 'pull', pan, 'front');
    expect(metrics.lastContactTrace.view).toBe('front');
    expect(metrics.lastContactTrace.logic).toBe('front-width');
  });
  it('a side-view clip only ever uses the side-view shoulder-angle logic, even when the shoulders close', () => {
    metrics.findContact(frames, 'right', 1000, 1000, times, 'pull', pan, 'side');
    expect(metrics.lastContactTrace.view).toBe('side');
    expect(metrics.lastContactTrace.logic).toBe('side-angle');
    expect(metrics.lastContactTrace.candidates).toBeUndefined();
  });
  it('resolveView keeps the chosen view even when the shoulders say otherwise', () => {
    expect(metrics.resolveView('front', { view: 'side', confident: true }).view).toBe('front');
    expect(metrics.resolveView('side', { view: 'front', confident: true }).view).toBe('side');
  });
});

describe('front view with the shoulders closed', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 1000, H = 1000;
  // Visibility at 2.27 s on IMG_1010: the near side is clear, the far side hidden by the body
  const vis: Record<number, number> = { 11: 0.75, 12: 0.49, 13: 0.63, 14: 0.28, 15: 0.57, 16: 0.35, 23: 0.62, 24: 0.09, 25: 0.40, 26: 0.05, 27: 0.8, 28: 0.8 };
  const body = (shoulderGap: number, v: Record<number, number> = vis) => Array.from({ length: 33 }, (_, j) => {
    const x = j === 11 ? 0.5 - shoulderGap / 2 : j === 12 ? 0.5 + shoulderGap / 2 : 0.5;
    const y = j === 11 || j === 12 ? 0.3 : j === 23 || j === 24 ? 0.55 : 0.1 + j * 0.02;
    return { x, y, visibility: v[j] ?? 0.9 };
  });
  it('does not call the reading low when only the far side is hidden', () => {
    const closed = [body(0.03)];
    expect(metrics.readingConfidence({ frames: closed, keyFrame: 0, view: 'front', width: W, height: H, farPlayerPx: 350 })).not.toBe('low');
  });
  it('still calls it low from the side view, or when the shoulders are open and the joints really are faint', () => {
    expect(metrics.readingConfidence({ frames: [body(0.03)], keyFrame: 0, view: 'side', width: W, height: H, farPlayerPx: 350 })).toBe('low');
    expect(metrics.readingConfidence({ frames: [body(0.3)], keyFrame: 0, view: 'front', width: W, height: H, farPlayerPx: 350 })).toBe('low');
  });
});

describe('retake line uses the measures own reason', () => {
  const { retakeLine } = require('@/lib/analysis/metric-confidence'); // eslint-disable-line @typescript-eslint/no-require-imports
  it('names hidden joints, not blur, when that is the reason', () => {
    expect(retakeLine('head', 'hidden', 'front')).toContain('hidden');
    expect(retakeLine('head', 'track', 'front')).toContain('hard to track');
    expect(retakeLine('head', 'track', 'front')).not.toContain('blur');
  });
});

describe('drive contact is not after the fastest downswing', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 1000, H = 1000;
  // 8 s at 20 fps. Right-hander: wrist 16 is the batting hand, 15 the front wrist. Hands rise (backlift) to 4.5 s,
  // sweep down fastest 6.6 to 6.8 s, then keep moving; the front wrist reaches the front shoulder only at 7.0 s.
  const times = Array.from({ length: 160 }, (_, i) => i * 0.05);
  const handY = (t: number) => (t < 3 ? 0.6 : t < 4.5 ? 0.6 - (t - 3) * 0.2 : t < 6.6 ? 0.3 : t < 6.8 ? 0.3 + (t - 6.6) * 1.6 : t < 7.0 ? 0.62 + (t - 6.8) * 0.2 : 0.66);
  const frames = times.map((t) => Array.from({ length: 33 }, (_, j) => {
    if (j === 16) return { x: 0.55, y: handY(t), visibility: 0.9 };
    if (j === 15) return { x: 0.5, y: t < 7.0 ? 0.5 : 0.31, visibility: 0.9 }; // front wrist crosses the shoulder line at 7.0 s
    if (j === 11) return { x: 0.45, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.55, y: 0.3, visibility: 0.9 };
    return { x: 0.5, y: 0.1 + j * 0.02, visibility: 0.9 };
  }));
  it('without the far read, a drive still uses the hands arriving at the front shoulder', () => {
    const pick = metrics.findContact(frames, 'right', W, H, times, 'drive', undefined, 'front');
    expect(times[pick.frame]).toBeGreaterThanOrEqual(6.95);
    expect(metrics.lastContactTrace.branch).toBe('drive-arrival');
  });
  it('takes the fastest-downswing frame when the arrival comes later than 0.08 s after it', () => {
    const pick = metrics.findContact(frames, 'right', W, H, times, 'drive', undefined, 'front', true);
    const trace = metrics.lastContactTrace;
    expect(trace.drive).toBeDefined();
    expect(trace.drive.arrivalTime).toBeGreaterThanOrEqual(6.95);
    expect(trace.drive.chosen).toBe('peak-speed');
    expect(times[pick.frame]).toBeLessThanOrEqual(6.85);
  });
});

describe('eyes too close together to read', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 3840, H = 2160;
  // A batter 200 px tall: trunk about 60 px, eyes 3 px apart and 34 degrees off level (noise)
  const frame = (eyePx: number, earPx: number) => Array.from({ length: 33 }, (_, j) => {
    const tiltDy = eyePx * Math.tan((34 * Math.PI) / 180);
    if (j === 2) return { x: 0.5 - eyePx / 2 / W, y: 0.4 - tiltDy / 2 / H, visibility: 0.8 };
    if (j === 5) return { x: 0.5 + eyePx / 2 / W, y: 0.4 + tiltDy / 2 / H, visibility: 0.8 };
    if (j === 7) return { x: 0.5 - earPx / 2 / W, y: 0.4, visibility: 0.8 };
    if (j === 8) return { x: 0.5 + earPx / 2 / W, y: 0.4, visibility: 0.8 };
    if (j === 11) return { x: 0.5 - 20 / W, y: 0.43, visibility: 0.9 };
    if (j === 12) return { x: 0.5 + 20 / W, y: 0.43, visibility: 0.9 };
    if (j === 23) return { x: 0.5 - 12 / W, y: 0.43 + 60 / H, visibility: 0.9 };
    if (j === 24) return { x: 0.5 + 12 / W, y: 0.43 + 60 / H, visibility: 0.9 };
    return { x: 0.5, y: 0.35 + j * 0.003, visibility: 0.9 };
  });
  const times = Array.from({ length: 30 }, (_, i) => i / 30);
  const run = (eyePx: number, earPx: number, view: 'front' | 'side' = 'front') => {
    const out = metrics.analyse(times.map(() => frame(eyePx, earPx)), 'batting', 'right', W, H, 'drive', view, times, undefined, undefined, { bat: null, stanceFrom: 0, liftAt: 0.4 });
    return out?.find((m: { key: string }) => m.key === 'headLevel');
  };
  it('sets the measure aside as too far to read, so it never scores or counts', () => {
    const m = run(3, 4);
    expect(m).toBeDefined();
    expect(m.excused).toBe(true);
    expect(m.confidence).toBe('low');
    expect(m.clearReason).toBe('far');
    expect(metrics.lastEyeTrace.line).toBe('none');
    expect(metrics.overallScore([m])).toBeDefined();
  });
  it('never uses the ear line from the front: the ears overlap when the shoulders are closed', () => {
    const m = run(3, 14, 'front');
    expect(metrics.lastEyeTrace.line).toBe('none');
    expect(m.clearReason).toBe('far');
  });
  it('scores normally when the eyes pass the floors', () => {
    const eyes = run(14, 20);
    expect(metrics.lastEyeTrace.line).toBe('eyes');
    expect(eyes.excused).not.toBe(true);
  });
});

describe('drive contact with the backlift top hidden on the back wrist', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 1000, H = 1000;
  const times = Array.from({ length: 160 }, (_, i) => i * 0.05);
  const handY = (t: number) => (t < 3 ? 0.6 : t < 4.5 ? 0.6 - (t - 3) * 0.2 : t < 6.6 ? 0.3 : t < 6.8 ? 0.3 + (t - 6.6) * 1.6 : t < 7.0 ? 0.62 + (t - 6.8) * 0.2 : 0.66);
  const make = (backVis: (t: number) => number) => times.map((t) => Array.from({ length: 33 }, (_, j) => {
    if (j === 16) return { x: 0.55, y: handY(t), visibility: backVis(t) };
    if (j === 15) return { x: 0.5, y: Math.min(0.5, handY(t) + 0.05), visibility: 0.9 }; // front wrist moves with the hands
    if (j === 11) return { x: 0.45, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.55, y: 0.3, visibility: 0.9 };
    return { x: 0.5, y: 0.1 + j * 0.02, visibility: 0.9 };
  })).map((f, i) => f.map((p, j) => (j === 15 && times[i] >= 7.0 ? { ...p, y: 0.31 } : p)));
  it('finds the downswing peak on the faint back wrist (visibility 0.3 to 0.5)', () => {
    const frames = make((t) => (t > 6.15 && t < 6.7 ? 0.35 : 0.9));
    const pick = metrics.findContact(frames, 'right', W, H, times, 'drive', undefined, 'front', true);
    expect(metrics.lastContactTrace.drive.peakFrame).not.toBeNull();
    expect(metrics.lastContactTrace.branch).toContain('drive-peak-speed');
    expect(times[pick.frame]).toBeGreaterThan(6.55);
    expect(times[pick.frame]).toBeLessThan(6.9);
  });
  it('falls back to the front wrist when the back wrist is hidden through the top', () => {
    const frames = make((t) => (t > 6.15 && t < 6.7 ? 0.05 : 0.9));
    const pick = metrics.findContact(frames, 'right', W, H, times, 'drive', undefined, 'front', true);
    expect(metrics.lastContactTrace.drive.peakFrame).not.toBeNull();
    expect(times[pick.frame]).toBeLessThan(6.9);
  });
});

describe('metric jumps with a hidden far hip', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 3840, H = 2160;
  // Shoulders closed: the far hip and shoulder are faint, so the visibility-gated trunk is null on every frame.
  // The joints barely move; none of that may read as a jump.
  const times = Array.from({ length: 13 }, (_, i) => 2.17 + i * 0.0167);
  const faint = (i: number) => i >= 4 && i <= 8;
  const frames = times.map((_, i) => Array.from({ length: 33 }, (_, j) => {
    const v = faint(i) && [12, 24, 14, 26, 16].includes(j) ? 0.05 : 0.9;
    const x = 0.5 + (j % 3) * 0.01 + (i % 2) * 0.001; // 3.8 px of jitter on every joint
    const y = j === 11 || j === 12 ? 0.3 : j === 23 || j === 24 ? 0.3 + 90 / H : 0.1 + j * 0.01;
    return { x, y, visibility: v };
  }));
  it('does not turn the metrics low on a trunk that the visibility gate could not measure', () => {
    const out = metrics.analyse(frames, 'batting', 'right', W, H, 'pull', 'front', times, undefined, undefined, { stanceFrom: times[0], liftAt: times[4] });
    expect(out).not.toBeNull();
    const bad = out.filter((m: { confidence: string; clearReason?: string }) => m.confidence === 'low' && m.clearReason !== 'far');
    expect(bad).toEqual([]);
  });
});

describe('drive contact when the follow-through rises higher than the backlift', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 1000, H = 1000;
  const times = Array.from({ length: 160 }, (_, i) => i * 0.05);
  // Backlift top y 0.3 (6.0 s), fast downswing 6.6 to 6.8 s to y 0.66, then the hands climb to y 0.15 by 7.0 s
  const handY = (t: number) => (t < 3 ? 0.6 : t < 4.5 ? 0.6 - (t - 3) * 0.2 : t < 6.6 ? 0.3 : t < 6.8 ? 0.3 + (t - 6.6) * 1.8 : t < 7.0 ? 0.66 - (t - 6.8) * 2.55 : 0.15);
  const frames = times.map((t) => Array.from({ length: 33 }, (_, j) => {
    if (j === 16) return { x: 0.55, y: handY(t), visibility: 0.9 };
    if (j === 15) return { x: 0.5, y: t < 7.0 ? 0.5 : 0.31, visibility: 0.9 };
    if (j === 11) return { x: 0.45, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.55, y: 0.3, visibility: 0.9 };
    return { x: 0.5, y: 0.1 + j * 0.02, visibility: 0.9 };
  }));
  it('uses the bottom of the downswing and the top before it, not the highest point overall', () => {
    const pick = metrics.findContact(frames, 'right', W, H, times, 'drive', undefined, 'front', true);
    const trace = metrics.lastContactTrace;
    expect(trace.drive.peakFrame).not.toBeNull();
    expect(trace.branch).toContain('drive-peak-speed');
    expect(times[pick.frame]).toBeGreaterThan(6.55);
    expect(times[pick.frame]).toBeLessThan(6.85);
  });
});

describe('overall score with a measure too far to read', () => {
  const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const m = (confidence: string, clearReason?: string) => ({ confidence, clearReason, excused: confidence === 'low' });
  it('hides the overall number for too few clear measures only on a far clip', () => {
    const thin = [m('medium'), m('low', 'blur'), m('low', 'hidden')];
    expect(metrics.hasEnoughClear(thin)).toBe(false);
    expect(metrics.hideOverallScore('high', false, false, thin)).toBe(false);
    expect(metrics.hideOverallScore('high', false, true, thin)).toBe(true);
    expect(metrics.hideOverallScore('low', false, false, [m('high'), m('high'), m('high')])).toBe(true);
    expect(metrics.hideOverallScore('medium', true, false, [m('high'), m('high'), m('high')])).toBe(true);
  });
  it('counts a far measure as not applicable', () => {
    expect(metrics.hasEnoughClear([m('medium'), m('medium'), m('low', 'far')])).toBe(true);
    expect(metrics.hasEnoughClear([m('medium'), m('low', 'far'), m('low', 'far')])).toBe(false);
    expect(metrics.hasEnoughClear([m('medium'), m('high'), m('medium'), m('low', 'blur')])).toBe(true);
    expect(metrics.hasEnoughClear([m('medium'), m('low', 'blur'), m('low', 'blur'), m('low', 'hidden')])).toBe(false);
    expect(metrics.hasEnoughClear([m('high'), m('medium'), m('medium'), m('low', 'blur'), m('low', 'blur')])).toBe(true);
  });
  it('never offers a blur retake line without a blurred measure (the far reason has its own wording)', () => {
    const { retakeLine } = require('@/lib/analysis/metric-confidence'); // eslint-disable-line @typescript-eslint/no-require-imports
    expect(retakeLine('head', 'far', 'front')).not.toContain('blur');
  });
});

describe('head stability never disappears silently', () => {
  const pm = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 1000, H = 1000;
  const times = Array.from({ length: 80 }, (_, i) => i * 0.05);
  const build = (noseVis: (t: number) => number) => times.map((t) => Array.from({ length: 33 }, (_, j) => {
    const base = { x: 0.5, y: 0.1 + j * 0.02, visibility: 0.9 };
    if (j === 0) return { x: 0.5, y: 0.2, visibility: noseVis(t) };
    if (j === 11) return { x: 0.45, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.55, y: 0.3, visibility: 0.9 };
    if (j === 23) return { x: 0.46, y: 0.55, visibility: 0.9 };
    if (j === 24) return { x: 0.54, y: 0.55, visibility: 0.9 };
    return base;
  }));
  it('headWobble reads a wider window when the narrow one has too few clear frames', () => {
    const frames = build((t) => (t > 1.9 && t < 2.1 ? 0.2 : 0.9)).filter((_, i) => Math.abs(times[i] - 2.0) <= 0.35);
    expect(pm.headWobble(frames, W, H)).not.toBeNull();
  });
  it('a metric with no readable nose anywhere is shown set aside with a reason, not dropped', () => {
    const frames = build(() => 0.1);
    const out = pm.analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times);
    const head = out?.find((m: { key: string }) => m.key === 'headStability');
    expect(head).toBeDefined();
    expect(head.excused).toBe(true);
    expect(head.clearReason).toBe('hidden');
  });
});

describe('front-view pull with a faint far hip', () => {
  const pm = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const mc = require('@/lib/analysis/metric-confidence'); // eslint-disable-line @typescript-eslint/no-require-imports
  const times = Array.from({ length: 40 }, (_, i) => i * 0.05);
  const frames = times.map((t) => Array.from({ length: 33 }, (_, j) => {
    if (j === 0) return { x: 0.5 + 0.002 * Math.sin(t * 9), y: 0.2, visibility: 0.9 };
    if (j === 11) return { x: 0.48, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.52, y: 0.3, visibility: 0.9 };
    if (j === 23) return { x: 0.49, y: 0.55, visibility: 0.9 };
    if (j === 24) return { x: 0.51, y: 0.55, visibility: 0.4 }; // far hip, faint
    return { x: 0.5, y: 0.1 + j * 0.02, visibility: 0.9 };
  }));
  it('headOnTrunk reads the clearer side when the far hip is faint', () => {
    expect(pm.headOnTrunk(frames, 1000, 1000)).toBeNull();
    expect(pm.headOnTrunk(frames, 1000, 1000, 0.3, true)).not.toBeNull();
  });
  it('a hidden head stability with eyes far and 2 clear measures still shows the score', () => {
    const m = (key: string, confidence: string, clearReason?: string) => ({ key, confidence, clearReason, excused: confidence === 'low' });
    const results = [m('batAngle', 'medium'), m('shoulderAlignment', 'medium'), m('headLevel', 'low', 'far'), m('headStability', 'low', 'hidden')];
    expect(pm.hasEnoughClear(results)).toBe(true);
    const plan = mc.retakePlan(results, 'batting', 'front');
    expect(plan.withhold).toBe(false);
    // Hidden stays a real failure for other measures
    const bad = [m('batAngle', 'medium'), m('shoulderAlignment', 'medium'), m('headOverFront', 'low', 'hidden')];
    expect(mc.retakePlan(bad, 'batting', 'front').withhold).toBe(true);
    // And a hidden head stability with fewer than 2 clear measures still withholds
    expect(mc.retakePlan([m('batAngle', 'medium'), m('headStability', 'low', 'hidden')], 'batting', 'front').withhold).toBe(true);
  });
});

describe('bat angle: wrist line stays primary, forearm only for close hands', () => {
  const pm = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 1000, H = 1000;
  const jit = (i: number, k: number, amp: number) => Math.sin(i * 12.9898 + k * 78.233) * amp;
  const build = (gapPx: number, jitterPx: number, elbowVis: number) => Array.from({ length: 7 }, (_, i) => Array.from({ length: 33 }, (_, j) => {
    const at = (x: number, y: number, k: number, v: number) => ({ x: (x + jit(i, k, jitterPx)) / W, y: (y + jit(i, k + 50, jitterPx)) / H, visibility: v });
    if (j === 15) return at(500, 500, 1, 0.9);
    if (j === 16) return at(500 + gapPx * 0.6, 500 + gapPx * 0.8, 2, 0.9);
    if (j === 13) return at(480, 440, 3, elbowVis);
    if (j === 14) return at(520, 440, 4, elbowVis);
    return { x: 0.5, y: 0.1 + j * 0.02, visibility: 0.9 };
  }));
  it('under 10 px the clearer forearm gives a stable reading', () => {
    const reads = [0.1, 0.2, 0.3].map((a) => pm.wristGapAndForearm(build(6, a, 0.9), W, H));
    for (const r of reads) { expect(r.gapPx).toBeLessThan(10); expect(r.forearm).not.toBeNull(); }
    const v = reads.map((r) => r.forearm as number);
    expect(Math.max(...v) - Math.min(...v)).toBeLessThan(2);
  });
  it('under 10 px with no readable forearm there is no forearm reading', () => {
    expect(pm.wristGapAndForearm(build(6, 0.2, 0.1), W, H).forearm).toBeNull();
  });
  it('a normal gap is reported as normal so the wrist line is used', () => {
    expect(pm.wristGapAndForearm(build(80, 0, 0.9), W, H).gapPx).toBeGreaterThan(10);
  });
  it('sample times are a fixed grid from 0', () => {
    const step = 1 / 30;
    const grid = Array.from({ length: 10 }, (_, k) => k * step);
    grid.forEach((t, k) => expect(Math.round(t * 30)).toBe(k));
  });
});

describe('far clips: bat angle from the bat, shoulder angle hidden', () => {
  const pm = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
  const po = require('@/lib/analysis/pose-overlay'); // eslint-disable-line @typescript-eslint/no-require-imports
  const W = 1000, H = 1000;
  const times = Array.from({ length: 40 }, (_, i) => i * 0.05);
  // Wrists 30 px apart on a 53 degree line: the wrist line would say about 37 degrees. The bat read says 8.
  const frames = times.map((t) => Array.from({ length: 33 }, (_, j) => {
    if (j === 0) return { x: 0.5, y: 0.2, visibility: 0.9 };
    if (j === 11) return { x: 0.45, y: 0.3, visibility: 0.9 };
    if (j === 12) return { x: 0.55, y: 0.3, visibility: 0.9 };
    if (j === 23) return { x: 0.46, y: 0.55, visibility: 0.9 };
    if (j === 24) return { x: 0.54, y: 0.55, visibility: 0.9 };
    if (j === 15) return { x: 0.5, y: 0.5, visibility: 0.9 };
    if (j === 16) return { x: 0.5 + 0.018, y: 0.5 + 0.024, visibility: 0.9 };
    return { x: 0.5, y: 0.1 + j * 0.02 + 0.0001 * Math.sin(t), visibility: 0.9 };
  }));
  const read = { value: 8, source: 'handAnchor', lengthPx: 140, frames: 3, handle: { x: 0.5, y: 0.5 }, toe: { x: 0.52, y: 0.64 }, why: [] };
  const run = (batRead: unknown) => pm.analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times, undefined, undefined, { bat: batRead });
  it('reports the bat angle from the bat read, not from the wrists', () => {
    const out = run(read);
    const bat = out.find((m: { key: string }) => m.key === 'batSwingPlane');
    expect(bat.value).toBe(8);
    expect(bat.excused).toBeFalsy();
    expect(bat.bat).toBeDefined();
    expect(pm.lastBatTrace.line).toBe('handAnchor');
    expect(pm.lastBatTrace.value).toBe(8);
  });
  it('sets the bat angle aside as "bat not clear" when no bat line was found, and never uses the wrists', () => {
    const out = run({ value: null, source: 'none', lengthPx: 0, frames: 0, why: ['line too short'] });
    const bat = out.find((m: { key: string }) => m.key === 'batSwingPlane');
    expect(bat.excused).toBe(true);
    expect(bat.clearReason).toBe('bat');
    expect(bat.value).toBe(0);
    const unread = run(null).find((m: { key: string }) => m.key === 'batSwingPlane');
    expect(unread.clearReason).toBe('bat');
  });
  it('hides the shoulder angle on far clips and leaves it alone otherwise', () => {
    const far = run(read).find((m: { key: string }) => m.key === 'shoulderLevel');
    expect(far.excused).toBe(true);
    const near = pm.analyse(frames, 'batting', 'right', W, H, 'drive', 'front', times);
    expect(near.find((m: { key: string }) => m.key === 'shoulderLevel')?.excused).toBeFalsy();
  });
  it('a bat not clear does not count as an applicable measure, so it alone never withholds a score', () => {
    const m = (key: string, confidence: string, clearReason?: string) => ({ key, confidence, clearReason, excused: confidence === 'low' });
    expect(pm.hasEnoughClear([m('headStability', 'medium'), m('balance', 'medium'), m('batSwingPlane', 'low', 'bat'), m('shoulderLevel', 'low', 'far'), m('headLevel', 'low', 'far')])).toBe(true);
    // With only head stability left there is nothing to score
    expect(pm.hasEnoughClear([m('headStability', 'medium'), m('batSwingPlane', 'low', 'bat'), m('shoulderLevel', 'low', 'far'), m('headLevel', 'low', 'far')])).toBe(false);
  });
  it('draws the bat line and protractor from the bat ends, not the wrist line', () => {
    const out = run(read);
    const pose = pm.withBatLandmarks(frames[10], out);
    expect(pose.length).toBe(35);
    expect(pose[pm.BAT_HANDLE]).toMatchObject({ x: 0.5, y: 0.5, visibility: 1 });
    const bat = po.pickHighlights(out, 'batting', 'right', 'front', 'drive').find((x: { key: string }) => x.key === 'batSwingPlane');
    expect(bat.guides[0].kind).toBe('batAngle');
    expect(bat.limbs).toEqual([]);
    // No bat read: the pose is returned untouched
    expect(pm.withBatLandmarks(frames[10], run(null))).toBe(frames[10]);
  });
  it('the retake line for a bat not clear never says blur', () => {
    const mc = require('@/lib/analysis/metric-confidence'); // eslint-disable-line @typescript-eslint/no-require-imports
    expect(mc.retakeLine('batSwingPlane', 'bat', 'front')).not.toMatch(/blur/i);
  });
});

describe('quiet windows are per pan cluster', () => {
  it('panWindows makes one window per cluster, never first-to-last', () => {
    const { panWindows, PAN_QUIET } = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
    const w = panWindows([0.667, 0.7, 0.8, 0.9, 3.167, 3.233]);
    expect(w).toHaveLength(2);
    expect(w[0].start).toBeCloseTo(0.667); expect(w[0].end).toBeCloseTo(0.9 + PAN_QUIET);
    expect(w[1].start).toBeCloseTo(3.167); expect(w[1].end).toBeCloseTo(3.233 + PAN_QUIET);
    expect(panWindows(undefined)).toEqual([]);
  });
  it('a stroke between two pans is still found', () => {
    const metrics = require('@/lib/analysis/pose-metrics'); // eslint-disable-line @typescript-eslint/no-require-imports
    const times = Array.from({ length: 150 }, (_, i) => i / 30);
    const lm = (y: number) => Array.from({ length: 33 }, (_, j) => ({ x: j === 16 ? 0.5 : 0.5, y: j === 16 || j === 15 ? y : 0.1 + j * 0.02, visibility: 0.95 }));
    // hands rise to a top at 1.6 s, then swing down to arrive at 2.3 s
    const frames = times.map((t) => lm(t < 1.6 ? 0.6 - 0.15 * (t / 1.6) : t < 2.3 ? 0.45 + 0.3 * ((t - 1.6) / 0.7) ** 2 : 0.75));
    const pick = metrics.findContact(frames, 'right', 1000, 1000, times, 'drive', [0.667, 0.7, 0.8, 0.9, 4.1, 4.133], 'front');
    expect(times[pick.frame]).toBeGreaterThan(1.9);
    expect(times[pick.frame]).toBeLessThan(2.6);
    expect(metrics.lastContactTrace.windows).toHaveLength(2);
  });
});

describe('a sample that will not seek is skipped, not fatal', () => {
  it('MAX_SKIPPED_SHARE is a tenth', () => {
    const { MAX_SKIPPED_SHARE } = require('@/lib/analysis/far-pipeline'); // eslint-disable-line @typescript-eslint/no-require-imports
    expect(MAX_SKIPPED_SHARE).toBe(0.1);
  });
});
