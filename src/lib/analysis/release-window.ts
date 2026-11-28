// Reading every native frame of the release window.
//
// The whole clip is sampled 30 times a second to find the ball, its bounce and its path. Speed
// needs better than that around the release, so this reads each frame the clip actually has from
// just before the ball first appears to the end of the window the speed is measured over,
// stamping each with the time the clip says it was shown.

import type { Sighting } from './ball-speed';
import { createTracker, type BallColour, type Point } from './ball-track';

/** Start a little before the first sighting, in the clip's own timeline, so the first frame is not missed */
export const WINDOW_BEFORE_MEDIA_SECONDS = 0.05;
/** Real seconds read after the first sighting (the speed itself uses the first quarter-second) */
export const WINDOW_REAL_SECONDS = 0.3;
/** A cap so a long high-rate clip cannot run away; the window is a fraction of a second */
export const MAX_WINDOW_FRAMES = 160;

export type WindowImage = { rgba: Uint8ClampedArray | Uint8Array; width: number; height: number };

/**
 * Times, in the clip's own timeline, of the native frames to read between `startMedia` and `endMedia`.
 * Uses the frame times from the file when there are any (so uneven frame spacing is kept); otherwise
 * an even grid at the playback rate.
 */
export function selectWindowFrames(args: {
  frameTimes: number[] | null;
  playbackFps: number;
  startMedia: number;
  endMedia: number;
}): number[] {
  const { frameTimes, playbackFps, startMedia, endMedia } = args;
  if (!(endMedia > startMedia)) return [];
  let times: number[];
  if (frameTimes && frameTimes.length > 0) {
    times = frameTimes.filter((t) => t >= startMedia - 1e-9 && t <= endMedia + 1e-9);
  } else {
    times = [];
    for (let k = Math.ceil(startMedia * playbackFps - 1e-9); k / playbackFps <= endMedia + 1e-9; k++) times.push(k / playbackFps);
  }
  return times.slice(0, MAX_WINDOW_FRAMES);
}

/**
 * Reads the listed frames in order and returns where the ball was seen, each sighting stamped with
 * its real time (the clip's timeline times `timeScale`, which is below 1 for slow-motion).
 * `read(i)` is responsible for getting frame i on screen and handing back its pixels.
 */
export async function trackReleaseWindow(args: {
  times: number[];
  timeScale: number;
  read: (index: number) => Promise<WindowImage>;
  videoWidth: number;
  videoHeight: number;
  ball: BallColour;
  seed: Point;
  onProgress?: (done: number, total: number) => void;
}): Promise<{ sightings: Sighting[]; realTimes: number[] }> {
  const tracker = createTracker({ videoWidth: args.videoWidth, videoHeight: args.videoHeight, ball: args.ball, seed: args.seed });
  for (let i = 0; i < args.times.length; i++) {
    const image = await args.read(i);
    tracker.push(image.rgba, image.width, image.height);
    args.onProgress?.(i + 1, args.times.length);
  }
  const realTimes = args.times.map((t) => t * args.timeScale);
  const sightings = tracker.sightings().map((p) => ({ frame: p.frame, x: p.x, y: p.y, t: realTimes[p.frame] }));
  return { sightings, realTimes };
}
