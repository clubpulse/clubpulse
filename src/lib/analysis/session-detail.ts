// Pure. The per-ball detail behind the session report: biomechanics rows, replay source and the Top 5 / Bottom 5 split.
// Reads result_json defensively, so older rows with fewer fields still give a clean (smaller) detail.

import { ballOf, type Ball } from '@/lib/analysis/session';

type Row = { id: string; created_at: string; analysis_type?: string; result_json?: unknown; coaching_paragraph?: string | null };

export type BallMetric = {
  key: string;
  label: string;
  /** Measured value, null when none was saved */
  value: number | null;
  unit: string | null;
  /** 0 to 100, null when none was saved */
  score: number | null;
  /** Part of a unique action: shown muted, left out of the mark */
  excused: boolean;
  readFrom?: string | null;
  ideal?: [number, number] | null;
  confidence?: string | null;
};

export type BallDetail = {
  n: number;
  id: string;
  mark: number | null;
  shot: string | null;
  fix: string | null;
  weakest: string | null;
  /** Name of the best-scoring measure that counted */
  strongest: string | null;
  metrics: BallMetric[];
  /** Delivery speed (km/h) and line / length when the row has them */
  speedKph: number | null;
  line: string | null;
  length: string | null;
  /** A saved clip: an https link, or a storage path the page turns into a short signed link */
  clipUrl: string | null;
  clipPath: string | null;
};

const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Every measure saved with a ball: label, measured value and unit if present, score, and whether it was excused. */
export function metricsOf(json: unknown): BallMetric[] {
  const list = obj(json)?.metrics;
  if (!Array.isArray(list)) return [];
  const out: BallMetric[] = [];
  list.forEach((raw, i) => {
    const m = obj(raw);
    const label = str(m?.label);
    if (!m || !label) return;
    const readFrom = str(m.readFrom);
    const ideal = Array.isArray(m.ideal) && m.ideal.length === 2 && num(m.ideal[0]) != null && num(m.ideal[1]) != null
      ? [num(m.ideal[0]) as number, num(m.ideal[1]) as number] as [number, number]
      : null;
    const confidence = str(m.confidence);
    out.push({
      key: str(m.key) ?? `m${i}`,
      label,
      value: num(m.value),
      unit: str(m.unit),
      score: num(m.score) === null ? null : Math.round(num(m.score)!),
      excused: m.excused === true,
      ...(readFrom ? { readFrom } : {}),
      ...(ideal ? { ideal } : {}),
      ...(confidence ? { confidence } : {}),
    });
  });
  return out;
}

const CLIP_URL_KEYS = ['clipUrl', 'clip_url', 'videoUrl', 'video_url', 'replayUrl', 'replay_url'];
const CLIP_PATH_KEYS = ['clipPath', 'clip_path', 'storagePath', 'storage_path'];

/** Where a ball's saved clip lives, if anywhere. Only https links or relative storage paths count. */
export function replaySourceOf(json: unknown): { clipUrl: string | null; clipPath: string | null } {
  const o = obj(json);
  let clipUrl: string | null = null;
  let clipPath: string | null = null;
  for (const k of CLIP_URL_KEYS) { const v = str(o?.[k]); if (v && /^https:\/\//i.test(v)) { clipUrl = v; break; } }
  for (const k of CLIP_PATH_KEYS) { const v = str(o?.[k]); if (v && !/^[a-z]+:/i.test(v) && !v.includes('..') && !v.startsWith('/')) { clipPath = v; break; } }
  return { clipUrl, clipPath };
}

/** One saved row as the full detail of ball number `n`. */
export function ballDetailOf(row: Row, n: number): BallDetail {
  const ball: Ball = ballOf(row);
  const json = obj(row.result_json);
  const metrics = metricsOf(row.result_json);
  const counted = metrics.filter((m) => !m.excused && m.score !== null);
  const strongest = counted.length ? [...counted].sort((a, b) => b.score! - a.score!)[0].label : null;
  const { clipUrl, clipPath } = replaySourceOf(row.result_json);
  const speed = num(json?.speed_kph) ?? num(json?.speedKph);
  return {
    n, id: row.id, mark: ball.mark, shot: ball.shot, fix: ball.fix, weakest: ball.weakest, strongest, metrics,
    speedKph: speed === null ? null : Math.round(speed), line: str(json?.line), length: str(json?.length), clipUrl, clipPath,
  };
}

export type Highlights = { top: BallDetail[]; bottom: BallDetail[] };

/**
 * Top and bottom balls by mark, never overlapping.
 * Under 2 scored balls: no highlights. 2 to 9: top half and bottom half (the middle ball of an odd count goes to the top).
 * 10 or more: Top 5 and Bottom 5. Ties keep ball order.
 */
export function pickHighlights(details: BallDetail[]): Highlights {
  const scored = details.filter((d) => d.mark !== null);
  if (scored.length < 2) return { top: [], bottom: [] };
  const high = [...scored].sort((a, b) => b.mark! - a.mark! || a.n - b.n);
  const per = Math.min(5, Math.ceil(scored.length / 2));
  const top = high.slice(0, per);
  const bottom = high.slice(per).slice(-per).reverse();
  return { top, bottom };
}

/** The ball to open first: the best marked ball, else the first. */
export function defaultBall(details: BallDetail[]): number {
  let best = -1;
  let at = 0;
  details.forEach((d, i) => { if (d.mark !== null && d.mark > best) { best = d.mark; at = i; } });
  return at;
}
