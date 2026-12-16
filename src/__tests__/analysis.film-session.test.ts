import { MAX_BALLS, pickBestWorst, segmentBalls, settledBalls, type FilmBall } from '@/lib/analysis/film-session';
import { splitDeliveries, splitShots } from '@/lib/analysis/shot-split';
import { L, type Landmark } from '@/lib/analysis/pose-metrics';

// A stick figure whose hands can be placed in torso lengths from the hips (same idea as the shot-split tests)
function frame(hx: number, hy: number): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  const set = (i: number, x: number, y: number) => { lm[i] = { x: x / 1000, y: y / 1000, visibility: 0.9 }; };
  set(L.lShoulder, 480, 300); set(L.rShoulder, 520, 300); set(L.lHip, 485, 500); set(L.rHip, 515, 500);
  set(L.lKnee, 485, 700); set(L.rKnee, 515, 700); set(L.lAnkle, 485, 900); set(L.rAnkle, 515, 900);
  const x = 500 + hx * 200, y = 500 + hy * 200;
  set(L.lWrist, x - 8, y); set(L.rWrist, x + 8, y);
  return lm;
}

const FPS = 30;
/** `balls` swings, one every `gap` seconds, with still stance between them. Returns frames and times. */
function net(balls: number, gap = 4, tail = 2): { frames: Landmark[][]; times: number[] } {
  const frames: Landmark[][] = [], times: number[] = [];
  const push = (lm: Landmark[]) => { frames.push(lm); times.push(frames.length / FPS); };
  for (let i = 0; i < 20; i++) push(frame(0.2, 0.2));
  for (let b = 0; b < balls; b++) {
    // a fast swing: hands travel 2 torso lengths in 5 frames, then settle
    for (let s = 0; s < 5; s++) push(frame(-0.6 + s * 0.4, 0.1 + s * 0.05));
    for (let s = 0; s < 6; s++) push(frame(1.0, 0.3));
    const still = Math.round(gap * FPS) - 11;
    for (let s = 0; s < still; s++) push(frame(0.2, 0.2));
  }
  for (let i = 0; i < Math.round(tail * FPS); i++) push(frame(0.2, 0.2));
  return { frames, times };
}

describe('segmentBalls', () => {
  it('splits a multi-ball recording into one window per ball, in order', () => {
    const { frames, times } = net(6);
    const balls = segmentBalls(frames, times, 1000, 1000);
    expect(balls).toHaveLength(6);
    expect(balls.map((b) => b.number)).toEqual([1, 2, 3, 4, 5, 6]);
    for (let i = 1; i < balls.length; i++) expect(balls[i].peakSec).toBeGreaterThan(balls[i - 1].peakSec);
  });

  it('never returns more than 18 balls', () => {
    const { frames, times } = net(24);
    const balls = segmentBalls(frames, times, 1000, 1000);
    expect(balls.length).toBeLessThanOrEqual(MAX_BALLS);
    expect(balls).toHaveLength(MAX_BALLS);
  });

  it('finds nothing in a still recording', () => {
    const frames = Array.from({ length: 120 }, () => frame(0.2, 0.2));
    const times = frames.map((_, i) => i / FPS);
    expect(segmentBalls(frames, times, 1000, 1000)).toEqual([]);
  });
});

describe('settledBalls (the live counter)', () => {
  it('counts a ball only after its follow-through, and the count never goes down as frames arrive', () => {
    const { frames, times } = net(5);
    let last = 0;
    for (let n = 10; n <= frames.length; n += 3) {
      const c = settledBalls(frames.slice(0, n), times.slice(0, n), 1000, 1000).length;
      expect(c).toBeGreaterThanOrEqual(last);
      expect(c - last).toBeLessThanOrEqual(1);
      last = c;
    }
    expect(last).toBe(5);
  });

  it('does not count a swing that has only just started', () => {
    const { frames, times } = net(1);
    const cut = 20 + 7; // mid-swing
    expect(settledBalls(frames.slice(0, cut), times.slice(0, cut), 1000, 1000)).toHaveLength(0);
  });
});

const ball = (number: number, score: number, contact?: number): FilmBall => ({ number, score, contact, startSec: number, endSec: number + 1 });

describe('settledBalls in bowling', () => {
  // Right arm comes over slowly: a delivery, not a batting swing (hand speed stays under the shot bar).
  const pose = (wristY: number): Landmark[] => {
    const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
    const set = (i: number, x: number, y: number) => { lm[i] = { x: x / 1000, y: y / 1000, visibility: 0.9 }; };
    set(L.lShoulder, 480, 300); set(L.rShoulder, 520, 300);
    set(L.lHip, 485, 500); set(L.rHip, 515, 500);
    set(L.lKnee, 485, 700); set(L.rKnee, 515, 700);
    set(L.lAnkle, 485, 900); set(L.rAnkle, 515, 900);
    set(L.lWrist, 490, 520);
    set(L.rWrist, 520, wristY);
    return lm;
  };
  const over = () => {
    const rise = Array.from({ length: 90 }, (_, i) => pose(520 - ((i + 1) / 90) * 360));
    const fall = Array.from({ length: 90 }, (_, i) => pose(160 + ((i + 1) / 90) * 360));
    return [...rise, ...fall];
  };
  it('counts deliveries the same way the finished bowling session does, not batting shots', () => {
    const frames = [...Array.from({ length: 20 }, () => pose(520)), ...over(), ...Array.from({ length: 90 }, () => pose(520)), ...over(), ...Array.from({ length: 40 }, () => pose(520))];
    const times = frames.map((_, i) => i / 30);
    const deliveries = splitDeliveries(frames, times, 'right', 1000, 1000);
    const shots = splitShots(frames, times, 1000, 1000);
    expect(deliveries.length).toBeGreaterThan(0);
    expect(shots).toHaveLength(0);
    const live = settledBalls(frames, times, 1000, 1000, 'bowling', 'right');
    expect(live).toHaveLength(deliveries.length);
    expect(live.map((b) => b.peak)).toEqual(deliveries.map((d) => d.peak));
    expect(settledBalls(frames, times, 1000, 1000, 'batting', 'right')).toHaveLength(0);
    expect(settledBalls(frames, times, 1000, 1000, 'bowling', 'left')).toHaveLength(0);
    expect(segmentBalls(frames, times, 1000, 1000, 'bowling', 'right').map((b) => b.peak)).toEqual(deliveries.map((d) => d.peak));
  });
});

describe('pickBestWorst', () => {
  it('takes the top 5 and bottom 5 of 18 with no overlap', () => {
    const balls = Array.from({ length: 18 }, (_, i) => ball(i + 1, (i * 37) % 100));
    const { best, worst } = pickBestWorst(balls);
    expect(best).toHaveLength(5);
    expect(worst).toHaveLength(5);
    const ids = new Set([...best, ...worst].map((b) => b.number));
    expect(ids.size).toBe(10);
    expect(Math.min(...best.map((b) => b.score))).toBeGreaterThanOrEqual(Math.max(...worst.map((b) => b.score)));
    expect(best.map((b) => b.score)).toEqual([...best.map((b) => b.score)].sort((a, b) => b - a));
    expect(worst.map((b) => b.score)).toEqual([...worst.map((b) => b.score)].sort((a, b) => a - b));
  });

  it('breaks equal scores by contact quality, then by order', () => {
    const balls = [ball(1, 80, 40), ball(2, 80, 90), ball(3, 80), ball(4, 10), ball(5, 10, 30), ball(6, 10, 70)];
    const { best, worst } = pickBestWorst(balls);
    expect(best.map((b) => b.number)).toEqual([2, 1, 3]);
    expect(worst.map((b) => b.number)).toEqual([4, 5, 6]);
  });

  it('with fewer than 10 balls splits what there is, without overlap', () => {
    for (const n of [2, 3, 5, 7, 9]) {
      const balls = Array.from({ length: n }, (_, i) => ball(i + 1, 50 + i));
      const { best, worst } = pickBestWorst(balls);
      expect(best.length).toBe(Math.floor(n / 2));
      expect(worst.length).toBe(Math.floor(n / 2));
      const ids = [...best, ...worst].map((b) => b.number);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('handles one ball and none', () => {
    expect(pickBestWorst([ball(1, 70)])).toEqual({ best: [expect.objectContaining({ number: 1 })], worst: [] });
    expect(pickBestWorst([])).toEqual({ best: [], worst: [] });
  });
});
