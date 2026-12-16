// Pure. The Film session: up to 18 balls filmed in one go. While the camera runs, each ball played is counted as
// soon as its follow-through is over (no tap), and afterwards the balls are ranked into a best set and a work-on set.
//
// A ball is one window from the splitter the finished session uses: splitShots when batting, splitDeliveries when bowling.

import { splitDeliveries, splitShots, type ShotWindow } from './shot-split';
import type { Landmark } from './pose-metrics';

export type FilmMode = 'batting' | 'bowling';

export const MAX_BALLS = 18;
/** The follow-through kept after the fastest moment, as splitShots keeps it (seconds) */
const FOLLOW_THROUGH = 0.8;

export type BallWindow = ShotWindow & { /** 1-based position in the session */ number: number; startSec: number; endSec: number; peakSec: number };

function toBall(w: ShotWindow, number: number, times: number[]): BallWindow {
  return { ...w, number, startSec: times[w.start], endSec: times[w.end], peakSec: times[w.peak] };
}

/** Every ball in a finished recording, in order, never more than 18 (a longer session keeps the first 18). */
export function segmentBalls(frames: Landmark[][], times: number[], w: number, h: number, mode: FilmMode = 'batting', hand: 'right' | 'left' = 'right'): BallWindow[] {
  const windows = mode === 'bowling' ? splitDeliveries(frames, times, hand, w, h) : splitShots(frames, times, w, h);
  return windows.slice(0, MAX_BALLS).map((win, i) => toBall(win, i + 1, times));
}

/**
 * The balls that are finished so far in a recording that is still running. A ball counts once its follow-through has
 * been seen, so the counter never ticks for a swing that is still going and never goes backwards.
 */
export function settledBalls(frames: Landmark[][], times: number[], w: number, h: number, mode: FilmMode = 'batting', hand: 'right' | 'left' = 'right'): BallWindow[] {
  const n = Math.min(frames.length, times.length);
  if (n === 0) return [];
  const latest = times[n - 1];
  return segmentBalls(frames.slice(0, n), times.slice(0, n), w, h, mode, hand).filter((b) => latest - b.peakSec >= FOLLOW_THROUGH - 1e-6);
}

export type FilmBall = {
  number: number;
  score: number;
  /** How cleanly the bat met the ball, 0 to 100; breaks ties between equal scores. Unknown counts as lowest. */
  contact?: number | null;
  shot?: string;
  contactSec?: number | null;
  view?: 'front' | 'side';
  startSec: number;
  endSec: number;
};

const byQuality = (a: FilmBall, b: FilmBall) => b.score - a.score || (b.contact ?? -1) - (a.contact ?? -1) || a.number - b.number;

/**
 * The best set and the work-on set. Each holds up to `size` balls (5), the same ball is never in both, and with fewer than
 * 10 balls the balls are split as evenly as they go: best gets the larger half when the count is odd and the middle ball
 * is left out of the work-on set. Best is highest score first; work-on is lowest score first.
 */
export function pickBestWorst(balls: FilmBall[], size = 5): { best: FilmBall[]; worst: FilmBall[] } {
  if (balls.length < 2) return { best: balls.slice(), worst: [] };
  const ranked = balls.slice().sort(byQuality);
  const k = Math.min(size, Math.floor(ranked.length / 2));
  return { best: ranked.slice(0, k), worst: ranked.slice(-k).reverse() };
}
