/**
 * Far-distance batting read for an uploaded clip: find the people, track them, pick the batter, crop and enlarge
 * the batter, run the pose model on the crop and put the landmarks back in full-frame coordinates.
 *
 * This is the batting read for every uploaded clip. People are found with RTMDet (person) and the batter's crop is read with RTMPose-m,
 * both ONNX in onnxruntime-web, loaded from /api/models/<name> (private storage or a CDN, never git). There is no MediaPipe fallback:
 * when a model cannot load, or the batter cannot be picked, the read says so (see lastFarFailure) and the caller tells the person.
 *
 * Runs on the player's device. Nothing here uploads a frame or a landmark anywhere.
 */

import type { Box, Detection } from '@/lib/analysis/player-track';
import { PlayerTracker } from '@/lib/analysis/player-track';
import { DET_PAD, DET_SIZE, letterbox, parseDetections, toDetTensor } from '@/lib/analysis/rtmdet';
import { chooseBatter, SURE_MARGIN } from '@/lib/analysis/batter-select';
import { usablePose, smoothCrops, toFrame, upscaleSize, poseBox, type Frame } from '@/lib/analysis/crop-map';
import { filterJoints } from '@/lib/analysis/joint-filter';
import { farClipNotice, SMALL_PLAYER_MESSAGE, SMALL_START_MESSAGE } from '@/lib/analysis/framing';
import type { Landmark } from '@/lib/analysis/pose-metrics';
import {
  MODEL_INPUT, cropSource, decodeSimcc, keypointsToFrame, mapCoco17, modelBox, toTensor,
} from '@/lib/analysis/rtmw-decode';

// Hosts: the MediaPipe wasm loader (only the bat finder still uses it) and the ONNX wasm come from jsDelivr, already in the CSP.
// The two RTM model files come from this site's /api/models route, which redirects to private storage (a *.supabase.co link, in connect-src) or a CDN.
export const FAR_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm';
/** The bat finder (bat-read.ts) still uses MediaPipe's object detector for the "baseball bat" class. The batter is never found with it. */
export const FAR_PERSON_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite';
export const FAR_ORT_WASM_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
/**
 * The extracted end2end.onnx files of RTMPose-m (body7, 256x192, 17 keypoints, Apache-2.0) and RTMDet person (Apache-2.0). They are NOT in the repo:
 * they are uploaded once to private storage (migration 20261216000011) or a CDN (RTM_MODEL_BASE_URL) and reached through these two paths.
 */
export const FAR_POSE_MODEL_PATH = '/api/models/rtmpose-m';
export const FAR_DETECTOR_MODEL_PATH = '/api/models/rtmdet-person';
const MODEL_CACHE = 'shiftup-pose-models-v2';
/** Thrown when a model file cannot be fetched or started, so the caller can say that plainly. */
export const MODEL_UNAVAILABLE = 'model-unavailable';

/** Detect every this many sampled frames; the tracker carries the boxes in between */
const DETECT_EVERY = 3;
const FIRST_SECOND = 1;
/** Under this many pixels tall the batter is small in the frame: the read still runs, but a start that could not be read says so */
export const SMALL_BODY_PX = 200;
/** A box may be used this far before the track's first detection (half a sampled step) */
const BOX_LEAD = 0.02;
/** Blanking carries on this long after the last pan-flagged frame */
export const PAN_HOLD = 0.5;
/** A box height change between samples above this share is a zoom: the crop follows it raw */
export const ZOOM_CHANGE = 0.2;

/** ?farlog=1 prints why frames are rejected */
function farLog(): boolean {
  try { return new URLSearchParams(window.location.search).get('farlog') === '1'; } catch { return false; }
}
/** A body box that moves faster than this many body heights a second is the camera panning or zooming, not the batter.
 * Measured on IMG_1002 and IMG_1010: stroke max 0.91 to 1.01, whip pan 1.85 to 3.3, zoom up to 5.5. */
export const PAN_SPEED = 1.25;

/** Why the last far read gave nothing (null when it produced a read). Printed by the caller so the far path never ends silently. */
export let lastFarFailure: string | null = null;
function failFar(reason: string): null {
  lastFarFailure = reason;
  console.info(`[far] no far read: ${reason}`);
  return null;
}

/** The far read gives up only when more than this share of its samples would not seek */
export const MAX_SKIPPED_SHARE = 0.1;

export type FarRead = {
  frames: Landmark[][];
  times: number[];
  seen: number;
  extra: number;
  backend: 'rtmpose-m';
  /** Which ONNX execution provider ran (webgpu, webgl, wasm) */
  engine: string | null;
  /** The batter's median height in source pixels: the far read judges size by this, not by share of frame */
  playerPx: number;
  /** One calm sentence for the player, when the batter is very small */
  notice: string | null;
  /** Times of the sampled frames flagged as camera pan or zoom: the stroke is never looked for just after them */
  panTimes: number[];
  /** The pick was close: the read is not guessed, the caller asks the person to film again (tap-to-confirm is not built yet) */
  unsure: boolean;
  /** Milliseconds per stage, for ?farlog=1 */
  timing?: FarTiming;
  /** A checksum of the rounded landmarks: two runs of the same clip should print the same one */
  checksum?: string;
};

export type FarTiming = { decodeMs: number; detectMs: number; poseMs: number; farMs: number; frames: number; backend: string; engine: string | null; threads: number | null; detector?: string | null; boxChecksum?: string };

export type FarOptions = {
  video: HTMLVideoElement;
  end: number;
  step: number;
  /** wait false skips the extra animation-frame wait (enough for the detector, which reads the decoded frame) */
  seekTo: (video: HTMLVideoElement, time: number, wait?: boolean) => Promise<void>;
  isCancelled: () => boolean;
  onProgress: (percent: number) => void;
};

// ---------- person detector ----------

export async function loadDetector(categories: string[] = ['person'], scoreThreshold = 0.15) {
  const { FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(FAR_WASM_URL);
  const options = {
    runningMode: 'IMAGE' as const,
    scoreThreshold,
    categoryAllowlist: categories,
    maxResults: 10,
  };
  // The CPU delegate gives the same boxes on every run; the GPU delegate can differ by a pixel between runs, which
  // moves the crop and so the landmarks. CPU is the default; ?det=gpu asks for the GPU (then CPU if it cannot start).
  const wantGpu = (() => { try { return new URLSearchParams(window.location.search).get('det') === 'gpu'; } catch { return false; } })();
  if (wantGpu) {
    try {
      const gpu = await ObjectDetector.createFromOptions(vision, { ...options, baseOptions: { modelAssetPath: FAR_PERSON_MODEL_URL, delegate: 'GPU' } });
      lastDetectorDelegate = 'GPU';
      return gpu;
    } catch { /* CPU below */ }
  }
  lastDetectorDelegate = 'CPU';
  return ObjectDetector.createFromOptions(vision, { ...options, baseOptions: { modelAssetPath: FAR_PERSON_MODEL_URL, delegate: 'CPU' } });
}

/** Which delegate the last person detector ran on, for the timing line */
export let lastDetectorDelegate: 'GPU' | 'CPU' | null = null;

// ---------- pose backends ----------

type PoseBackend = {
  name: FarRead['backend'];
  engine: string | null;
  threads?: number;
  /** Landmarks in full-frame normalised coordinates for the batter in this body box, or null */
  read: (video: HTMLVideoElement, body: Box, crop: Box | null, frame: Frame) => Promise<Landmark[] | null>;
  close: () => void;
};

async function cachedModel(url: string): Promise<Uint8Array> {
  if (typeof caches !== 'undefined') {
    try {
      const cache = await caches.open(MODEL_CACHE);
      const hit = await cache.match(url);
      if (hit) return new Uint8Array(await hit.arrayBuffer());
      const res = await fetch(url);
      if (!res.ok) throw new Error(`model ${res.status}`);
      await cache.put(url, res.clone());
      return new Uint8Array(await res.arrayBuffer());
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('model ')) throw err;
    }
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`model ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

type Ort = typeof import('onnxruntime-web');
type OrtSession = Awaited<ReturnType<Ort['InferenceSession']['create']>>;

async function loadOrt(): Promise<Ort> {
  const ort = await import('onnxruntime-web');
  ort.env.wasm.wasmPaths = FAR_ORT_WASM_URL;
  // Several wasm threads need cross-origin isolation (SharedArrayBuffer); without it one thread is all there is
  ort.env.wasm.numThreads = typeof crossOriginIsolated !== 'undefined' && crossOriginIsolated
    ? Math.max(1, Math.min(4, navigator.hardwareConcurrency || 1)) : 1;
  return ort;
}

/** The model file through /api/models; any failure to get it is reported as MODEL_UNAVAILABLE, never swallowed into a different model. */
async function modelBytes(path: string): Promise<Uint8Array> {
  try { return await cachedModel(path); } catch (err) { throw new Error(`${MODEL_UNAVAILABLE}: ${path} (${err instanceof Error ? err.message : String(err)})`); }
}

async function openSession(ort: Ort, bytes: Uint8Array, label: string): Promise<{ session: OrtSession; engine: string }> {
  // WebGPU first, then WebGL, then wasm. A provider that cannot start throws, so try each.
  // ?ep=wasm (or webgpu, webgl) pins one provider so a measurement run can be repeated exactly
  const wanted = (() => { try { return new URLSearchParams(window.location.search).get('ep'); } catch { return null; } })();
  const providers = wanted && ['webgpu', 'webgl', 'wasm'].includes(wanted) ? [wanted] : ['webgpu', 'webgl', 'wasm'];
  for (const provider of providers) {
    try {
      const session = await ort.InferenceSession.create(bytes, { executionProviders: [provider] });
      console.info(`[far] ${label} engine:`, provider, `(wasm threads ${ort.env.wasm.numThreads})`);
      return { session, engine: provider };
    } catch { /* next */ }
  }
  throw new Error(`${MODEL_UNAVAILABLE}: ${label} could not start on any engine`);
}

async function rtmposeBackend(): Promise<PoseBackend> {
  const ort = await loadOrt();
  const bytes = await modelBytes(FAR_POSE_MODEL_PATH);
  const { session: live, engine } = await openSession(ort, bytes, 'RTMPose-m');
  const input = MODEL_INPUT['rtmpose-m'];
  const canvas = document.createElement('canvas');
  canvas.width = input.width;
  canvas.height = input.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no canvas');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return {
    name: 'rtmpose-m',
    engine,
    threads: ort.env.wasm.numThreads,
    close: () => { void live.release(); },
    read: async (video, body, _crop, frame) => {
      const box = modelBox(body, input);
      const src = cropSource(box);
      ctx.clearRect(0, 0, input.width, input.height);
      ctx.drawImage(video, src.sx, src.sy, src.sw, src.sh, 0, 0, input.width, input.height);
      const data = ctx.getImageData(0, 0, input.width, input.height).data;
      const tensor = new ort.Tensor('float32', toTensor(data, input, 'rgb'), [1, 3, input.height, input.width]);
      const out = await live.run({ [live.inputNames[0]]: tensor });
      const sx = out[live.outputNames[0]].data as Float32Array;
      const sy = out[live.outputNames[1]].data as Float32Array;
      const points = keypointsToFrame(decodeSimcc(sx, sy, 17, input), box, input, frame);
      return mapCoco17(points);
    },
  };
}

// ---------- person detector (RTMDet, replaces MediaPipe's for the batter) ----------

export type PersonDetector = { engine: string; detect: (video: HTMLVideoElement) => Promise<Detection[]>; close: () => void };

export async function loadPersonDetector(): Promise<PersonDetector> {
  const ort = await loadOrt();
  const bytes = await modelBytes(FAR_DETECTOR_MODEL_PATH);
  const { session, engine } = await openSession(ort, bytes, 'RTMDet person');
  const canvas = document.createElement('canvas');
  canvas.width = DET_SIZE;
  canvas.height = DET_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('no canvas');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return {
    engine,
    close: () => { void session.release(); },
    detect: async (video) => {
      const w = video.videoWidth, h = video.videoHeight;
      const lb = letterbox(w, h);
      ctx.fillStyle = `rgb(${DET_PAD},${DET_PAD},${DET_PAD})`;
      ctx.fillRect(0, 0, DET_SIZE, DET_SIZE);
      ctx.drawImage(video, 0, 0, w, h, 0, 0, lb.width, lb.height);
      const data = ctx.getImageData(0, 0, DET_SIZE, DET_SIZE).data;
      const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', toDetTensor(data), [1, 3, DET_SIZE, DET_SIZE]) });
      const dets = out[session.outputNames[0]].data as Float32Array;
      const labels = out[session.outputNames[1]].data as ArrayLike<number | bigint>;
      return parseDetections(dets, labels, lb, w, h);
    },
  };
}

async function loadBackend(): Promise<PoseBackend> {
  return rtmposeBackend();
}

// ---------- tracks to per-frame boxes ----------

/** A raw person detection from the first-second pass, whatever the tracker did with it */
export type SeenPerson = { t: number; box: Box };

/** True when any person was detected under SMALL_BODY_PX tall within a step and a half of t (the batter's own track included) */
export function smallPersonNear(people: SeenPerson[], t: number, step: number): boolean {
  return people.some((p) => Math.abs(p.t - t) <= step * 1.5 && p.box.h < SMALL_BODY_PX && p.box.h > 0);
}

/** The batter's box at time t, interpolated between the track's points; null before it first appears */
export function boxAt(points: { t: number; box: Box }[], t: number): Box | null {
  if (points.length === 0) return null;
  // Before the track's first real detection there is no box: carrying the first one back would put a post-zoom
  // box on a pre-zoom scene. The first second is detected on every sampled frame, so a real detection is never far.
  if (t < points[0].t - BOX_LEAD) return null;
  if (t <= points[0].t) return points[0].box;
  const last = points[points.length - 1];
  if (t >= last.t) return t > last.t + 0.5 ? null : last.box;
  let i = 1;
  while (points[i].t < t) i++;
  const a = points[i - 1], b = points[i];
  const u = (t - a.t) / Math.max(b.t - a.t, 1e-6);
  const mix = (p: number, q: number) => p + (q - p) * u;
  return { x: mix(a.box.x, b.box.x), y: mix(a.box.y, b.box.y), w: mix(a.box.w, b.box.w), h: mix(a.box.h, b.box.h) };
}

/**
 * Low-pass the body box over time so the picture handed to the pose model does not jump or swell. Where `resetAt`
 * is true (the camera is panning) or the box height changes by more than ZOOM_CHANGE between samples (a zoom),
 * the raw box is used and the smoother restarts there, so the crop does not lag a fast move and lose the player.
 */
export function smoothBoxes(boxes: (Box | null)[], follow = 0.35, resetAt?: boolean[]): { boxes: (Box | null)[]; reset: boolean[] } {
  let s: Box | null = null;
  let prevRaw: Box | null = null;
  const reset: boolean[] = [];
  const out = boxes.map((b, i) => {
    if (!b) { reset.push(false); return s; }
    const zoom = prevRaw !== null && Math.abs(b.h - prevRaw.h) / Math.max(prevRaw.h, 1) > ZOOM_CHANGE;
    prevRaw = b;
    const hard = zoom || resetAt?.[i] === true;
    reset.push(hard);
    if (!s || hard) { s = { ...b }; return s; }
    const slow = follow / 4;
    const cx = s.x + s.w / 2 + (b.x + b.w / 2 - (s.x + s.w / 2)) * follow;
    const cy = s.y + s.h / 2 + (b.y + b.h / 2 - (s.y + s.h / 2)) * follow;
    const w = s.w + (b.w - s.w) * slow, h = s.h + (b.h - s.h) * slow;
    s = { x: cx - w / 2, y: cy - h / 2, w, h };
    return s;
  });
  return { boxes: out, reset };
}

/**
 * Frames where the batter's box is moving fast enough that the camera is panning. The pose there is not read
 * (the caller blanks it), so a whip pan cannot be taken for the stroke. Speed is the box centre's move in body
 * heights per second over the neighbouring samples.
 */
export function panFrames(bodies: (Box | null)[], times: number[], limit = PAN_SPEED): boolean[] {
  const c = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  return bodies.map((b, i) => {
    if (!b) return false;
    const lo = Math.max(0, i - 1), hi = Math.min(bodies.length - 1, i + 1);
    const a = bodies[lo], z = bodies[hi];
    if (!a || !z || hi === lo) return false;
    const dt = times[hi] - times[lo];
    if (dt <= 0) return false;
    const speed = Math.hypot(c(z).x - c(a).x, c(z).y - c(a).y) / Math.max(b.h, 1) / dt;
    return speed > limit;
  });
}

/** A short fingerprint of the batter boxes at one pixel: a different box means a different crop */
export function boxChecksum(boxes: (Box | null)[]): string {
  let h = 2166136261;
  for (const b of boxes) for (const v of b ? [b.x, b.y, b.w, b.h] : [-1, -1, -1, -1]) h = Math.imul(h ^ (Math.round(v) & 0xffff), 16777619) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/** A short fingerprint of the landmarks at 1e-3 of the frame: identical runs print the same text */
export function landmarkChecksum(frames: Landmark[][]): string {
  let h = 2166136261;
  for (const lm of frames) for (const p of lm) {
    for (const v of [Math.round(p.x * 1000), Math.round(p.y * 1000), Math.round((p.visibility ?? 0) * 100)]) {
      h = Math.imul(h ^ (v & 0xffff), 16777619) >>> 0;
    }
  }
  return h.toString(16).padStart(8, '0');
}

// ---------- the read ----------

/** Returns null when anything fails or the batter cannot be picked with confidence, so the normal read runs. */
export async function readFarClip(o: FarOptions): Promise<FarRead | null> {
  const { video } = o;
  const frame: Frame = { width: video.videoWidth, height: video.videoHeight };
  lastFarFailure = null;
  const started = performance.now();
  let decodeMs = 0, detectMs = 0, poseMs = 0;
  const timed = async (work: () => Promise<void>) => { const t0 = performance.now(); await work(); decodeMs += performance.now() - t0; };
  let backend: PoseBackend | null = null;
  let detectorEngine: string | null = null;
  try {
    // Pass 1: who is in the clip. Detect every few frames and let the tracker follow people between them.
    const detector = await loadPersonDetector();
    detectorEngine = detector.engine;
    const tracker = new PlayerTracker();
    const firstSecond: SeenPerson[] = [];
    let detectTotal = 0, detectSkipped = 0;
    // Seeking onto the very last frame ends the clip, so both passes stop one step short of it
    const last = o.end - o.step;
    try {
      // The first second is detected on every sampled frame so a batter who is in shot from the start is found at once
      for (let k = 0; k * o.step < last; k += k * o.step < FIRST_SECOND ? 1 : DETECT_EVERY) {
        const t = k * o.step;
        detectTotal += 1;
        try { await timed(() => o.seekTo(video, t, false)); } catch (err) {
          // One sample that will not seek (a busy machine) is skipped; the read only fails when too many are
          detectSkipped += 1;
          console.info(`[far] seek failed at ${t.toFixed(3)} s (detect pass): ${err instanceof Error ? err.message : String(err)}`);
          if (o.isCancelled()) return null;
          if (detectSkipped > MAX_SKIPPED_SHARE * detectTotal && detectTotal >= 10) return failFar(`${detectSkipped} of ${detectTotal} detect samples would not seek`);
          continue;
        }
        if (o.isCancelled()) return null;
        const d0 = performance.now();
        const dets: Detection[] = await detector.detect(video);
        detectMs += performance.now() - d0;
        if (t < FIRST_SECOND) dets.forEach((d) => firstSecond.push({ t, box: d.box }));
        tracker.update(t, dets);
        o.onProgress(Math.round((t / last) * 40));
      }
    } finally { detector.close(); }

    const choice = chooseBatter(tracker.tracks, frame);
    if (choice.id === null || choice.margin < SURE_MARGIN) console.info(`[far] batter not picked with confidence: id ${choice.id}, margin ${choice.margin}`);
    if (choice.id === null || choice.margin < SURE_MARGIN) return { frames: [], times: [], seen: 0, extra: 0, backend: 'rtmpose-m', engine: null, playerPx: 0, notice: null, panTimes: [], unsure: true };
    const batter = tracker.tracks.find((tr) => tr.id === choice.id);
    if (!batter) return failFar(`the chosen track ${choice.id} is not in the tracker (tracks: ${tracker.tracks.map((tr) => tr.id).join(',')})`);

    // Pass 2: one smoothed box per sampled frame, then pose on each crop
    // A fixed grid from t = 0: sample k is always at k * step, whatever frames are kept or rejected
    const times: number[] = [];
    for (let k = 0; k * o.step < last; k++) times.push(k * o.step);
    const raw = times.map((t) => boxAt(batter.points, t));
    const panning = panFrames(raw, times);
    if (farLog()) {
      const c = (b: Box) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
      const speeds = times.flatMap((t, i) => {
        const a = raw[Math.max(0, i - 1)], z = raw[Math.min(raw.length - 1, i + 1)], b = raw[i];
        if (!a || !z || !b || !panning[i]) return [];
        const dt = times[Math.min(raw.length - 1, i + 1)] - times[Math.max(0, i - 1)];
        return [{ t: Math.round(t * 1000) / 1000, speed: Math.round((Math.hypot(c(z).x - c(a).x, c(z).y - c(a).y) / Math.max(b.h, 1) / dt) * 100) / 100 }];
      });
      console.info('[far] pan frames', JSON.stringify(speeds));
    }
    const smoothed = smoothBoxes(raw, 0.35, panning);
    const bodies = smoothed.boxes;
    const crops = smoothCrops(bodies, frame, {}, smoothed.reset);
    backend = await loadBackend();
    const verbose = farLog();
    const unreadSmall: number[] = [];

    const frames: Landmark[][] = [];
    const kept: number[] = [];
    const keptBody: number[] = [];
    const keptPan: boolean[] = [];
    let seen = 0;
    let noBox = 0;
    let skipped = 0;
    for (let i = 0; i < times.length; i++) {
      try { await timed(() => o.seekTo(video, times[i])); } catch (err) {
        skipped += 1;
        console.info(`[far] seek failed at ${times[i].toFixed(3)} s (pose pass), sample skipped: ${err instanceof Error ? err.message : String(err)}`);
        if (o.isCancelled()) return null;
        if (skipped > MAX_SKIPPED_SHARE * times.length) return failFar(`${skipped} of ${times.length} pose samples would not seek`);
        continue;
      }
      if (o.isCancelled()) return null;
      const body = bodies[i];
      if (!body) noBox += 1;
      if (body) {
        const reader: PoseBackend = backend;
        const p0 = performance.now();
        const lm = await reader.read(video, body, crops[i], frame);
        poseMs += performance.now() - p0;
        if (lm && (poseBox(lm, frame) || usablePose(lm))) { frames.push(lm); kept.push(times[i]); keptBody.push(body.h); keptPan.push(panning[i]); seen += 1; }
        else {
          if (body.h < SMALL_BODY_PX && !panning[i]) unreadSmall.push(times[i]);
          if (verbose) {
            const visible: number = lm ? lm.filter((p: Landmark) => (p.visibility ?? 0) >= 0.5).length : 0;
            console.info(`[far] t=${times[i].toFixed(2)}s rejected: ${lm ? `only ${visible} joints visible` : 'no pose returned'}; batter ${Math.round(body.h)} px; model ${reader.name}; pan ${panning[i]}; reset ${smoothed.reset[i]}`);
          }
        }
      }
      else if (times[i] < FIRST_SECOND && smallPersonNear(firstSecond, times[i], o.step)) {
        // No usable box for the batter here (before a zoom, say) but a small body-shaped person was detected
        unreadSmall.push(times[i]);
        if (verbose) console.info(`[far] t=${times[i].toFixed(2)}s skipped: no batter box, a person under 200 px was detected`);
      }
      o.onProgress(40 + Math.round((i / times.length) * 60));
    }
    if (frames.length === 0) return failFar(`no frame read: ${times.length} sampled, ${noBox} without a batter box, ${times.length - noBox} read but rejected; batter track ${choice.id} of ${tracker.tracks.length}`);

    const heights = batter.points.filter((p) => p.seen).map((p) => p.box.h).sort((a, b) => a - b);
    const playerPx = heights[Math.floor(heights.length / 2)] ?? 0;
    const note = farClipNotice({ playerPx, videoHeightPx: frame.height, fps: 1 / o.step });
    // A pan blanks its frames and the PAN_HOLD seconds after the last one: the camera is still settling then
    const blankedAt = (i: number): boolean => {
      for (let k = i; k >= 0 && kept[i] - kept[k] <= PAN_HOLD; k--) if (keptPan[k]) return true;
      return false;
    };
    const filtered = filterJoints(frames, { fps: 1 / o.step, width: frame.width, height: frame.height, bodyHeights: keptBody, times: kept })
      // Not read while the camera whips round: every joint is marked unseen so the stroke is never found there
      .map((lm, i) => (blankedAt(i) ? lm.map((p) => ({ ...p, visibility: 0 })) : lm));
    const threads = backend.engine === 'wasm' ? (backend.threads ?? null) : null;
    const timing: FarTiming = { decodeMs: Math.round(decodeMs), detectMs: Math.round(detectMs), poseMs: Math.round(poseMs), farMs: Math.round(performance.now() - started), frames: kept.length, backend: backend.name, engine: backend.engine, threads, detector: detectorEngine, boxChecksum: boxChecksum(bodies) };
    return {
      timing, checksum: landmarkChecksum(filtered),
      frames: filtered, times: kept, seen, extra: 0, backend: backend.name, engine: backend.engine, playerPx,
      notice: note.tooSmall ? SMALL_PLAYER_MESSAGE : unreadSmall.length >= 3 ? SMALL_START_MESSAGE : note.advice,
      panTimes: times.filter((_, i) => panning[i]), unsure: false,
    };
  } catch (err) {
    return failFar(`error: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    backend?.close();
  }
}
