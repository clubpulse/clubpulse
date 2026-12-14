/**
 * Far-distance batting read for an uploaded clip: find the people, track them, pick the batter, crop and enlarge
 * the batter, run the pose model on the crop and put the landmarks back in full-frame coordinates.
 *
 * NOT YET MEASURED and OFF BY DEFAULT: it only runs when the page address has ?far=1 and the mode is batting.
 * Any failure returns null so the normal whole-frame read runs instead. The pose model is RTMPose-m (ONNX,
 * onnxruntime-web) with MediaPipe Heavy on the crop as the fallback when the ONNX model cannot load.
 *
 * Runs on the player's device. Nothing here uploads a frame or a landmark anywhere.
 */

import type { Box, Detection } from '@/lib/analysis/player-track';
import { PlayerTracker } from '@/lib/analysis/player-track';
import { chooseBatter, SURE_MARGIN } from '@/lib/analysis/batter-select';
import { smoothCrops, toFrame, upscaleSize, poseBox, type Frame } from '@/lib/analysis/crop-map';
import { filterJoints } from '@/lib/analysis/joint-filter';
import { farClipNotice, SMALL_PLAYER_MESSAGE } from '@/lib/analysis/framing';
import type { Landmark } from '@/lib/analysis/pose-metrics';
import {
  MODEL_INPUT, cropSource, decodeSimcc, keypointsToFrame, mapCoco17, modelBox, toTensor,
} from '@/lib/analysis/rtmw-decode';

// Hosts: the wasm loader and .wasm come from jsDelivr and the person detector and Heavy models from
// storage.googleapis.com, all already in the CSP. The RTMPose-m file is served from this site (see below).
export const FAR_WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.1.0/wasm';
export const FAR_PERSON_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/1/efficientdet_lite0.tflite';
export const FAR_HEAVY_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/latest/pose_landmarker_heavy.task';
export const FAR_ORT_WASM_URL = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
/**
 * The extracted end2end.onnx of RTMPose-m (body7, 256x192, 17 keypoints, about 54 MB, Apache-2.0). The file is NOT
 * in the repo: it has to be placed under public/ (or this path pointed at Hugging Face and the CSP extended)
 * after the file-size question is settled. When it is missing the read falls back to MediaPipe Heavy.
 */
export const FAR_POSE_MODEL_PATH = '/models/rtmpose-m/end2end.onnx';
const MODEL_CACHE = 'shiftup-pose-models-v1';

/** Detect every this many sampled frames; the tracker carries the boxes in between */
const DETECT_EVERY = 3;
/** Upscale the player to about this many pixels tall before the pose model (MediaPipe path) */
const TARGET_PLAYER_PX = 640;

export function farRequested(): boolean {
  try { return new URLSearchParams(window.location.search).get('far') === '1'; } catch { return false; }
}

export type FarRead = {
  frames: Landmark[][];
  times: number[];
  seen: number;
  extra: number;
  backend: 'rtmpose-m' | 'mediapipe-heavy';
  /** One calm sentence for the player, when the batter is very small */
  notice: string | null;
  /** The pick was close: the normal read is better than guessing, and tap-to-confirm is not built yet */
  unsure: boolean;
};

export type FarOptions = {
  video: HTMLVideoElement;
  end: number;
  step: number;
  seekTo: (video: HTMLVideoElement, time: number) => Promise<void>;
  isCancelled: () => boolean;
  onProgress: (percent: number) => void;
};

// ---------- person detector ----------

async function loadDetector() {
  const { FilesetResolver, ObjectDetector } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(FAR_WASM_URL);
  return ObjectDetector.createFromOptions(vision, {
    baseOptions: { modelAssetPath: FAR_PERSON_MODEL_URL, delegate: 'GPU' },
    runningMode: 'IMAGE',
    scoreThreshold: 0.15,
    categoryAllowlist: ['person'],
    maxResults: 10,
  });
}

// ---------- pose backends ----------

type PoseBackend = {
  name: FarRead['backend'];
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

async function rtmposeBackend(): Promise<PoseBackend> {
  const ort = await import('onnxruntime-web');
  ort.env.wasm.wasmPaths = FAR_ORT_WASM_URL;
  const bytes = await cachedModel(FAR_POSE_MODEL_PATH);
  // WebGPU first, then WebGL, then wasm, as the brief asks. A provider that cannot start throws, so try each.
  let session: Awaited<ReturnType<typeof ort.InferenceSession.create>> | null = null;
  for (const provider of ['webgpu', 'webgl', 'wasm']) {
    try { session = await ort.InferenceSession.create(bytes, { executionProviders: [provider] }); break; } catch { /* next */ }
  }
  if (!session) throw new Error('no onnx provider');
  const live = session;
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

async function heavyBackend(): Promise<PoseBackend> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
  const vision = await FilesetResolver.forVisionTasks(FAR_WASM_URL);
  const landmarker = await PoseLandmarker.createFromOptions(vision, {
    baseOptions: { modelAssetPath: FAR_HEAVY_MODEL_URL, delegate: 'GPU' },
    runningMode: 'IMAGE',
    numPoses: 1,
  });
  const canvas = document.createElement('canvas');
  return {
    name: 'mediapipe-heavy',
    close: () => landmarker.close(),
    read: async (video, body, crop) => {
      if (!crop) return null;
      const size = upscaleSize(crop, body, TARGET_PLAYER_PX);
      canvas.width = size.width;
      canvas.height = size.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(video, crop.x, crop.y, crop.w, crop.h, 0, 0, size.width, size.height);
      const found = landmarker.detect(canvas);
      const lm = found.landmarks?.[0];
      if (!lm) return null;
      return toFrame(lm as Landmark[], crop, { width: video.videoWidth, height: video.videoHeight });
    },
  };
}

async function loadBackend(): Promise<PoseBackend> {
  try { return await rtmposeBackend(); } catch { return heavyBackend(); }
}

// ---------- tracks to per-frame boxes ----------

/** The batter's box at time t, interpolated between the track's points; null before it first appears */
export function boxAt(points: { t: number; box: Box }[], t: number): Box | null {
  if (points.length === 0) return null;
  if (t <= points[0].t) return t < points[0].t - 0.5 ? null : points[0].box;
  const last = points[points.length - 1];
  if (t >= last.t) return t > last.t + 0.5 ? null : last.box;
  let i = 1;
  while (points[i].t < t) i++;
  const a = points[i - 1], b = points[i];
  const u = (t - a.t) / Math.max(b.t - a.t, 1e-6);
  const mix = (p: number, q: number) => p + (q - p) * u;
  return { x: mix(a.box.x, b.box.x), y: mix(a.box.y, b.box.y), w: mix(a.box.w, b.box.w), h: mix(a.box.h, b.box.h) };
}

/** Low-pass the body box over time so the picture handed to the pose model does not jump or swell */
export function smoothBoxes(boxes: (Box | null)[], follow = 0.35): (Box | null)[] {
  let s: Box | null = null;
  return boxes.map((b) => {
    if (!b) return s;
    if (!s) { s = { ...b }; return s; }
    const slow = follow / 4;
    const cx = s.x + s.w / 2 + (b.x + b.w / 2 - (s.x + s.w / 2)) * follow;
    const cy = s.y + s.h / 2 + (b.y + b.h / 2 - (s.y + s.h / 2)) * follow;
    const w = s.w + (b.w - s.w) * slow, h = s.h + (b.h - s.h) * slow;
    s = { x: cx - w / 2, y: cy - h / 2, w, h };
    return s;
  });
}

// ---------- the read ----------

/** Returns null when anything fails or the batter cannot be picked with confidence, so the normal read runs. */
export async function readFarClip(o: FarOptions): Promise<FarRead | null> {
  const { video } = o;
  const frame: Frame = { width: video.videoWidth, height: video.videoHeight };
  let backend: PoseBackend | null = null;
  try {
    // Pass 1: who is in the clip. Detect every few frames and let the tracker follow people between them.
    const detector = await loadDetector();
    const tracker = new PlayerTracker();
    const detectStep = o.step * DETECT_EVERY;
    try {
      for (let t = 0, n = 0; t < o.end; t += detectStep, n++) {
        await o.seekTo(video, t);
        if (o.isCancelled()) return null;
        const found = detector.detect(video);
        const dets: Detection[] = (found.detections ?? []).flatMap((d) => {
          const b = d.boundingBox;
          return b ? [{ box: { x: b.originX, y: b.originY, w: b.width, h: b.height }, score: d.categories[0]?.score ?? 0 }] : [];
        });
        tracker.update(t, dets);
        o.onProgress(Math.round((t / o.end) * 40));
      }
    } finally { detector.close(); }

    const choice = chooseBatter(tracker.tracks, frame);
    if (choice.id === null || choice.margin < SURE_MARGIN) return { frames: [], times: [], seen: 0, extra: 0, backend: 'mediapipe-heavy', notice: null, unsure: true };
    const batter = tracker.tracks.find((tr) => tr.id === choice.id);
    if (!batter) return null;

    // Pass 2: one smoothed box per sampled frame, then pose on each crop
    const times: number[] = [];
    for (let t = 0; t < o.end; t += o.step) times.push(t);
    const bodies = smoothBoxes(times.map((t) => boxAt(batter.points, t)));
    const crops = smoothCrops(bodies, frame);
    backend = await loadBackend();

    const frames: Landmark[][] = [];
    const kept: number[] = [];
    let seen = 0;
    for (let i = 0; i < times.length; i++) {
      await o.seekTo(video, times[i]);
      if (o.isCancelled()) return null;
      const body = bodies[i];
      if (body) {
        const lm = await backend.read(video, body, crops[i], frame);
        if (lm && poseBox(lm, frame)) { frames.push(lm); kept.push(times[i]); seen += 1; }
      }
      o.onProgress(40 + Math.round((i / times.length) * 60));
    }
    if (frames.length === 0) return null;

    const heights = batter.points.filter((p) => p.seen).map((p) => p.box.h).sort((a, b) => a - b);
    const playerPx = heights[Math.floor(heights.length / 2)] ?? 0;
    const note = farClipNotice({ playerPx, videoHeightPx: frame.height, fps: 1 / o.step });
    const filtered = filterJoints(frames, { fps: 1 / o.step, width: frame.width, height: frame.height });
    return {
      frames: filtered, times: kept, seen, extra: 0, backend: backend.name,
      notice: note.tooSmall ? SMALL_PLAYER_MESSAGE : note.advice, unsure: false,
    };
  } catch {
    return null;
  } finally {
    backend?.close();
  }
}
