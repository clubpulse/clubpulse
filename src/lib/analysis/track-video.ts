// Tracks a ball through a video file in the browser, and reads its speed from the real frame timing.
//
// Two passes. The first samples the whole clip 30 times a second to find the ball, its bounce and
// its path. The second reads every native frame the clip has around the release, stamped with the
// time the clip says each was shown, and measures speed from that. The clip's own frame rate comes
// from the file (or is measured while it plays); slow-motion clips are timed by the rate they were
// recorded at, not the rate they play back at.

import { estimateReleaseSpeed, type Scale } from './ball-speed';
import { createTracker, MAX_SECONDS, PROCESS_WIDTH, SAMPLE_FPS, type BallColour, type TrackResult } from './ball-track';
import { describeFrameRate, frameStartTimes, readMp4Timing, windowTimingTrust } from './clip-timing';
import { selectWindowFrames, trackReleaseWindow, WINDOW_BEFORE_MEDIA_SECONDS, WINDOW_REAL_SECONDS } from './release-window';

export type TrackVideoOptions = {
  ball: BallColour;
  scale?: Scale | null;
  /** The rate a slow-motion clip was recorded at, when the file does not say */
  recordedFps?: number | null;
  onProgress?: (done: number) => void;
};

function once(target: EventTarget, event: string, failEvent = 'error'): Promise<void> {
  return new Promise((resolve, reject) => {
    const done = () => {
      target.removeEventListener(event, done);
      target.removeEventListener(failEvent, failed);
      resolve();
    };
    const failed = () => {
      target.removeEventListener(event, done);
      target.removeEventListener(failEvent, failed);
      reject(new Error("This video can't be read here. MP4 and MOV clips work best."));
    };
    target.addEventListener(event, done);
    target.addEventListener(failEvent, failed);
  });
}

type FrameCallbackVideo = HTMLVideoElement & {
  requestVideoFrameCallback?: (callback: (now: number, metadata: { mediaTime: number }) => void) => number;
};

/** The times the browser shows the first frames at, when it can say (not every browser can) */
function measureFrameTimes(video: HTMLVideoElement, wanted = 40, maxMs = 1500): Promise<number[] | null> {
  const withCallback = video as FrameCallbackVideo;
  const request = withCallback.requestVideoFrameCallback?.bind(withCallback);
  if (!request) return Promise.resolve(null);
  return new Promise((resolve) => {
    const times: number[] = [];
    let settled = false;
    const settle = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.pause();
      resolve(times.length >= 5 ? times : null);
    };
    const timer = setTimeout(settle, maxMs);
    const tick = (_now: number, metadata: { mediaTime: number }) => {
      times.push(metadata.mediaTime);
      if (times.length >= wanted) settle();
      else request(tick);
    };
    request(tick);
    video.currentTime = 0;
    video.play().catch(settle);
  });
}

/** The clip's frame rate and, when the file lists them, when each frame is shown */
async function readClipTiming(file: Blob, video: HTMLVideoElement, override: number | null) {
  const mp4 = await readMp4Timing(file);
  let frameTimes: number[] | null = null;
  let from: 'container' | 'measured' | null = null;
  if (mp4) {
    frameTimes = frameStartTimes(mp4);
    from = 'container';
  } else {
    frameTimes = await measureFrameTimes(video);
    from = frameTimes ? 'measured' : null;
  }
  const info = describeFrameRate({ frameTimes, frameTimesFrom: from, captureFps: mp4?.captureFps ?? null, override });
  // Times seen while playing are a sample of the first second, not a list of every frame
  return { info, frameTimes: from === 'container' ? frameTimes : null };
}

/**
 * Tracks the ball through a video file on this device. Steps through the clip frame by frame,
 * so it takes a few seconds; onProgress is called with 0 to 1 as it goes.
 */
export async function trackBallInVideo(file: Blob, options: TrackVideoOptions): Promise<TrackResult> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  try {
    video.src = url;
    await once(video, 'loadeddata');
    // iPhones only hand over frames once the video has started at least once
    await video.play().catch(() => undefined);
    video.pause();

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    if (!videoWidth || !videoHeight) throw new Error("This video can't be read here. MP4 and MOV clips work best.");
    const duration = Number.isFinite(video.duration) ? video.duration : MAX_SECONDS;
    const frames = Math.max(1, Math.min(MAX_SECONDS * SAMPLE_FPS, Math.floor(duration * SAMPLE_FPS)));

    const { info, frameTimes } = await readClipTiming(file, video, options.recordedFps ?? null);

    const scale = Math.min(1, PROCESS_WIDTH / videoWidth);
    const width = Math.round(videoWidth * scale);
    const height = Math.round(videoHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot read video frames.');

    const seekTo = async (time: number) => {
      const target = Math.min(Math.max(0, duration - 0.001), Math.max(0, time));
      if (Math.abs(video.currentTime - target) > 1e-4) {
        const seeked = once(video, 'seeked');
        video.currentTime = target;
        await seeked;
      }
    };
    const grab = () => {
      context.drawImage(video, 0, 0, width, height);
      return context.getImageData(0, 0, width, height).data;
    };

    // Pass 1: sample the clip to find the ball. Each sample covers 1/30 s of the clip's timeline,
    // which is 1/30 s of real time for a normal clip and less for slow-motion.
    const tracker = createTracker({
      videoWidth,
      videoHeight,
      ball: options.ball,
      scale: options.scale,
      fps: SAMPLE_FPS / info.timeScale,
      timing: windowTimingTrust(info, []),
    });
    for (let i = 0; i < frames; i++) {
      // The middle of each frame's time slot, so rounding never lands on a neighbour
      await seekTo((i + 0.5) / SAMPLE_FPS);
      tracker.push(grab(), width, height);
      if (i % 5 === 0) {
        options.onProgress?.(((i + 1) / frames) * 0.8);
        // Let the page repaint its progress bar
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    const sampled = tracker.finish();

    // Pass 2: every native frame around the release, with the clip's own timestamps
    let speed = sampled.speed;
    let mode: 'native' | 'sampled' = 'sampled';
    let framesRead = 0;
    try {
      if (!options.scale) throw new Error('no distance marked, so no speed to read');
      const first = sampled.ball_positions[0];
      const firstSeen = (first.frame + 0.5) / SAMPLE_FPS;
      const bounceMedia = sampled.bounce_frame !== null ? (sampled.bounce_frame + 0.5) / SAMPLE_FPS : null;
      const endMedia = Math.min(firstSeen + WINDOW_REAL_SECONDS / info.timeScale, bounceMedia ?? Infinity, duration);
      const times = selectWindowFrames({
        frameTimes,
        playbackFps: info.playbackFps,
        startMedia: Math.max(0, firstSeen - WINDOW_BEFORE_MEDIA_SECONDS),
        endMedia,
      });
      if (times.length >= 6) {
        const typicalGap = 1 / info.playbackFps;
        const window = await trackReleaseWindow({
          times,
          timeScale: info.timeScale,
          videoWidth,
          videoHeight,
          ball: options.ball,
          seed: { x: first.x, y: first.y },
          read: async (i) => {
            // The middle of this frame's time on screen, so the picture shown is this frame and not a neighbour
            const gap = i + 1 < times.length ? times[i + 1] - times[i] : typicalGap;
            await seekTo(times[i] + Math.min(gap, 2 * typicalGap) / 2);
            return { rgba: grab(), width, height };
          },
          onProgress: (done, total) => options.onProgress?.(0.8 + (done / total) * 0.2),
        });
        if (window.sightings.length >= 4) {
          speed = estimateReleaseSpeed(window.sightings, info.fps, options.scale ?? null, {
            bounceTime: bounceMedia !== null ? bounceMedia * info.timeScale : null,
            timing: windowTimingTrust(info, window.realTimes),
          });
          mode = 'native';
          framesRead = times.length;
        }
      }
    } catch {
      // Keep the speed from the sampled frames; it carries the same timing doubt
    }
    options.onProgress?.(1);
    return {
      ...sampled,
      // Frame numbers in ball_positions count samples of the clip's own timeline, which the overlay relies on
      fps: SAMPLE_FPS,
      speed,
      speed_kph: speed.kph,
      timing: {
        fps: info.fps,
        playbackFps: info.playbackFps,
        source: info.source,
        slowMotion: info.slowMotion,
        variable: info.variable,
        mode,
        framesRead,
        maxGapRatio: info.maxGapRatio,
      },
    };
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}
