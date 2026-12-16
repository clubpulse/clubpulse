// Reads one ball's own clip on this device: the ball's path (the existing colour tracker) and the batter's pose (MediaPipe, Apache 2.0)
// in a single pass over the frames. Nothing leaves the device. No model other than MediaPipe is used, and no figure is built from it.
// Browser only. The pure parts (events, bat, gates) live in src/lib/net-lab/replay and are tested there.
import type { NormalizedLandmark, PoseLandmarker } from '@mediapipe/tasks-vision';
import { BALL_COLOURS, createTracker, MAX_SECONDS, PROCESS_WIDTH, SAMPLE_FPS, type BallColour } from '@/lib/analysis/ball-track';
import { readFileClipInfo } from '@/lib/analysis/frame-rate';
import { detectView, type Landmark } from '@/lib/analysis/pose-metrics';
import { readBat } from '@/lib/net-lab/replay/bat';
import { eventsFromTrack, findImpact, samplesFromTrack } from '@/lib/net-lab/replay/events';
import { REPLAY_VERSION, type PoseSample, type ReplayAnalysis } from '@/lib/net-lab/replay/types';

// Keep in step with @mediapipe/tasks-vision in package.json (the wasm must match the JS bundle). Both hosts are already allowed by the CSP.
const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm';
const MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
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

async function loadPose(): Promise<PoseLandmarker | null> {
  try {
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const vision = await FilesetResolver.forVisionTasks(WASM_URL);
    const make = (delegate: 'GPU' | 'CPU') => PoseLandmarker.createFromOptions(vision, { baseOptions: { modelAssetPath: MODEL_URL, delegate }, runningMode: 'IMAGE', numPoses: 2 });
    return await make('GPU').catch(() => make('CPU'));
  } catch { return null; }
}

/** Of the people found, the one nearest to where the batter was a moment ago; the first time, the tallest. */
function pickPerson(people: NormalizedLandmark[][], prev: Landmark[] | null): NormalizedLandmark[] | null {
  if (!people.length) return null;
  const centre = (p: Landmark[]) => ({ x: (p[23].x + p[24].x) / 2, y: (p[23].y + p[24].y) / 2 });
  if (prev) {
    const c = centre(prev);
    return people.reduce((a, b) => (Math.hypot(centre(b).x - c.x, centre(b).y - c.y) < Math.hypot(centre(a).x - c.x, centre(a).y - c.y) ? b : a));
  }
  const tall = (p: Landmark[]) => Math.abs(p[0].y - Math.max(p[27].y, p[28].y));
  return people.reduce((a, b) => (tall(b) > tall(a) ? b : a));
}

export async function readClip(blob: Blob, o: { hand: 'RHB' | 'LHB'; onProgress?: ReadProgress; signal?: AbortSignal }): Promise<{ analysis: ReplayAnalysis; fpsKnown: boolean; poseOk: boolean }> {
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

    const pose = await loadPose();
    // the model is closed on every way out: done, cancelled or failed
    try {
      let trackers = BALL_COLOURS.map((c) => ({ colour: c.value as BallColour, t: createTracker({ videoWidth: vw, videoHeight: vh, ball: c.value as BallColour }), seen: 0 }));
      const poses: PoseSample[] = [];
      let prev: Landmark[] | null = null;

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
        if (pose) {
          try {
            const found = pose.detect(canvas).landmarks;
            const person = pickPerson(found, prev);
            if (person) { prev = person.map((l) => ({ x: l.x, y: l.y, z: l.z, visibility: l.visibility })); poses.push({ t: (i + 0.5) / SAMPLE_FPS, lm: prev }); }
          } catch { /* a frame it cannot read is a gap, not an error */ }
        }
        if (i % 4 === 0) { o.onProgress?.((i + 1) / frames, 'reading'); await new Promise((r) => setTimeout(r, 0)); }
      }

      // The tracker with the most sightings is the ball colour. With none, there is no ball path and the screen says so.
      const best = trackers.map((tr) => { try { return tr.t.finish(); } catch { return null; } }).filter((r) => r !== null).sort((a, b) => b!.ball_positions.length - a!.ball_positions.length)[0] ?? null;
      const ball = best ? samplesFromTrack(best) : [];
      const events = best ? eventsFromTrack(best, ball) : { releaseT: null, bounceT: null, impactT: null };
      const fps = info.fps && info.fps > 0 ? info.fps : SAMPLE_FPS;
      const view = poses.length >= 6 ? (() => { const v = detectView(poses.map((p) => p.lm), vw, vh); return { view: v.view, confident: v.confident }; })() : null;
      const bat = readBat(poses, null, vw, vh);
      if (bat.ok) events.impactT = findImpact(ball, bat.lines, events.bounceT, vw / vh);
      o.onProgress?.(1, 'reading');
      return {
        analysis: { version: REPLAY_VERSION, fps, duration, width: vw, height: vh, ball, events, pose: poses, view, source: 'device', world: null },
        fpsKnown: !!info.fps,
        poseOk: !!pose,
      };
    } finally { pose?.close(); }
  } finally {
    video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url);
  }
}
