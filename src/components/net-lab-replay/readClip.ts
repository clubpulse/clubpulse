// Reads one ball's own clip on this device: the ball's path, with the existing colour tracker. Nothing leaves the device.
// The batter's body is NOT read here: the tracker service reads it (RTMDet + RTMPose) and stores it for the ball, and the replay page merges
// it in (src/lib/net-lab/replay/clip-pose.ts). No pose model runs on a phone or in a browser.
// Browser only. The pure parts (events, gates) live in src/lib/net-lab/replay and are tested there.
import { BALL_COLOURS, createTracker, MAX_SECONDS, PROCESS_WIDTH, SAMPLE_FPS, type BallColour } from '@/lib/analysis/ball-track';
import { readFileClipInfo } from '@/lib/analysis/frame-rate';
import { eventsFromTrack, samplesFromTrack } from '@/lib/net-lab/replay/events';
import { REPLAY_VERSION, type ReplayAnalysis } from '@/lib/net-lab/replay/types';

/** The ball colour is picked from the first frames: whichever colour tracker finds the most sightings keeps going. */
const PROBE_FRAMES = 18;

export type ReadProgress = (done: number, phase: 'clip' | 'reading') => void;

const once = (target: EventTarget, ok: string): Promise<void> => new Promise((res, rej) => {
  const done = () => { target.removeEventListener(ok, done); target.removeEventListener('error', fail); res(); };
  const fail = () => { target.removeEventListener(ok, done); target.removeEventListener('error', fail); rej(new Error("This clip can't be read here.")); };
  target.addEventListener(ok, done); target.addEventListener('error', fail);
});

/** Downloads the clip once into memory. The same blob plays in the player, so scrubbing never goes back to the network. */
export async function fetchClip(url: string, signal?: AbortSignal): Promise<Blob> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('The clip could not be loaded.');
  return res.blob();
}

export async function readClip(blob: Blob, o: { onProgress?: ReadProgress; signal?: AbortSignal }): Promise<{ analysis: ReplayAnalysis; fpsKnown: boolean }> {
  const info = await readFileClipInfo(blob).catch(() => ({ fps: null, preSlowed: false }));
  const url = URL.createObjectURL(blob);
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.preload = 'auto';
  try {
    video.src = url;
    await once(video, 'loadeddata');
    await video.play().catch(() => undefined);
    video.pause();
    const vw = video.videoWidth, vh = video.videoHeight;
    if (!vw || !vh) throw new Error("This clip can't be read here.");
    const duration = Number.isFinite(video.duration) ? video.duration : MAX_SECONDS;
    const frames = Math.max(1, Math.min(MAX_SECONDS * SAMPLE_FPS, Math.floor(Math.min(duration, MAX_SECONDS) * SAMPLE_FPS)));
    const scale = Math.min(1, PROCESS_WIDTH / vw);
    const cw = Math.round(vw * scale), ch = Math.round(vh * scale);
    const canvas = document.createElement('canvas'); canvas.width = cw; canvas.height = ch;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('This browser cannot read video frames.');

    let trackers = BALL_COLOURS.map((c) => ({ colour: c.value as BallColour, t: createTracker({ videoWidth: vw, videoHeight: vh, ball: c.value as BallColour }), seen: 0 }));
    for (let i = 0; i < frames; i++) {
      if (o.signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
      const time = Math.min(Math.max(0, duration - 0.001), (i + 0.5) / SAMPLE_FPS);
      if (Math.abs(video.currentTime - time) > 1e-4) { const s = once(video, 'seeked'); video.currentTime = time; await s; }
      ctx.drawImage(video, 0, 0, cw, ch);
      const data = ctx.getImageData(0, 0, cw, ch).data;
      for (const tr of trackers) { tr.t.push(data, cw, ch); }
      if (i === PROBE_FRAMES && trackers.length > 1) {
        const scored = trackers.map((tr) => { try { return { tr, n: tr.t.finish().ball_positions.length }; } catch { return { tr, n: 0 }; } });
        const win = scored.reduce((a, b) => (b.n > a.n ? b : a));
        trackers = [win.tr];
      }
      if (i % 4 === 0) { o.onProgress?.((i + 1) / frames, 'reading'); await new Promise((r) => setTimeout(r, 0)); }
    }

    // The tracker with the most sightings is the ball colour. With none, there is no ball path and the screen says so.
    const best = trackers.map((tr) => { try { return tr.t.finish(); } catch { return null; } }).filter((r) => r !== null).sort((a, b) => b!.ball_positions.length - a!.ball_positions.length)[0] ?? null;
    const ball = best ? samplesFromTrack(best) : [];
    const events = best ? eventsFromTrack(best, ball) : { releaseT: null, bounceT: null, impactT: null };
    const fps = info.fps && info.fps > 0 ? info.fps : SAMPLE_FPS;
    o.onProgress?.(1, 'reading');
    return {
      analysis: { version: REPLAY_VERSION, fps, duration, width: vw, height: vh, ball, events, pose: [], view: null, source: 'device', world: null },
      fpsKnown: !!info.fps,
    };
  } finally {
    video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url);
  }
}
