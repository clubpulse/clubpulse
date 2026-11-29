import type { Hand, HipTrack, PoseClip, SpeedInput, Vec3 } from './types';

/** Every native frame of a 20 second clip at 60 fps. */
export const MAX_FRAMES = 1200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const QUALITY = /^[mlf]+$/;
const ALLOWED = new Set(['hand', 'times', 'frames', 'quality', 'coverage', 'sourceFps', 'hipTrack', 'speed', 'poseFramesId']);
const BAD = 'That clip could not be read.';

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isFrame = (f: unknown): f is Vec3[] =>
  Array.isArray(f) && f.length === 33 && f.every((p) => Array.isArray(p) && p.length === 3 && p.every((v) => finite(v) && Math.abs(v) < 20));

export type ParsedPose = { clip: PoseClip; poseFramesId: string | null };
export type ParseResult = { ok: true; value: ParsedPose } | { ok: false; error: string };

function parseHipTrack(raw: unknown, n: number): HipTrack | null | 'bad' {
  if (raw == null) return null;
  if (typeof raw !== 'object') return 'bad';
  const t = raw as Record<string, unknown>;
  if (!Array.isArray(t.hip) || t.hip.length !== n || !Array.isArray(t.trunkPx) || t.trunkPx.length !== n || typeof t.steadyCamera !== 'boolean') return 'bad';
  if (!t.hip.every((p) => p && typeof p === 'object' && finite((p as { x: unknown }).x) && finite((p as { y: unknown }).y))) return 'bad';
  if (!t.trunkPx.every(finite)) return 'bad';
  return { hip: (t.hip as { x: number; y: number }[]).map((p) => ({ x: p.x, y: p.y })), trunkPx: t.trunkPx as number[], steadyCamera: t.steadyCamera };
}

function parseSpeed(raw: unknown): SpeedInput | null | 'bad' {
  if (raw == null) return null;
  if (typeof raw !== 'object') return 'bad';
  const s = raw as Record<string, unknown>;
  if (!finite(s.kph) || !finite(s.low) || !finite(s.high) || !['high', 'medium', 'low', 'none'].includes(s.confidence as string)) return 'bad';
  if (s.kph < 0 || s.kph > 250 || s.low > s.high) return 'bad';
  return { kph: s.kph, low: s.low, high: s.high, confidence: s.confidence as SpeedInput['confidence'] };
}

export function parsePoseClip(body: unknown): ParseResult {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { ok: false, error: BAD };
  const r = body as Record<string, unknown>;
  if (Object.keys(r).some((k) => !ALLOWED.has(k))) return { ok: false, error: BAD };
  if (r.hand !== 'right' && r.hand !== 'left') return { ok: false, error: 'Choose which arm you bowl with.' };
  if (!Array.isArray(r.frames) || r.frames.length < 15 || r.frames.length > MAX_FRAMES || !r.frames.every(isFrame)) return { ok: false, error: BAD };
  const n = r.frames.length;
  if (!Array.isArray(r.times) || r.times.length !== n) return { ok: false, error: BAD };
  const times = r.times as unknown[];
  if (!times.every((t, i) => finite(t) && t >= 0 && t <= 20 && (i === 0 || t >= (times[i - 1] as number)))) return { ok: false, error: BAD };
  const quality = r.quality == null ? null : r.quality;
  if (quality !== null && (typeof quality !== 'string' || quality.length !== n || !QUALITY.test(quality))) return { ok: false, error: BAD };
  const coverage = r.coverage == null ? null : r.coverage;
  if (coverage !== null && (!finite(coverage) || coverage < 0 || coverage > 1)) return { ok: false, error: BAD };
  const sourceFps = r.sourceFps == null ? null : r.sourceFps;
  if (sourceFps !== null && (!finite(sourceFps) || sourceFps < 1 || sourceFps > 960)) return { ok: false, error: BAD };
  const hipTrack = parseHipTrack(r.hipTrack, n);
  if (hipTrack === 'bad') return { ok: false, error: BAD };
  const speed = parseSpeed(r.speed);
  if (speed === 'bad') return { ok: false, error: BAD };
  const poseFramesId = r.poseFramesId == null ? null : r.poseFramesId;
  if (poseFramesId !== null && (typeof poseFramesId !== 'string' || !UUID.test(poseFramesId))) return { ok: false, error: BAD };
  return {
    ok: true,
    value: {
      poseFramesId,
      clip: { hand: r.hand as Hand, times: times as number[], frames: r.frames as Vec3[][], quality, coverage, sourceFps, hipTrack, speed },
    },
  };
}
