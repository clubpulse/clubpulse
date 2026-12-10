import { ACCURACY_TARGETS, CI_SHARE_OF_TARGET, type AccuracyId } from '../../src/lib/accuracy/targets';
import type { Calibration } from '../../src/lib/accuracy/calibration';

/** One way of filming a delivery or an innings. */
export type Condition = {
  view: 'side-on' | 'behind';
  /** Camera angle to the pitch in degrees: 0 square on, 90 down the pitch. */
  yaw: number;
  fps: number;
  /** One-sigma pose noise across the picture, metres. */
  noise: number;
  blur: number;
  depthRatio: number;
  stumps: boolean;
  seed: number;
};

export type Row = {
  clipId: string;
  metric: AccuracyId;
  truth: number;
  measured: number;
  /** Calibrated 90% half-width in the target's unit. */
  predicted: number;
  /** Half-width at calibration factor 1, for fitting. */
  predictedRaw: number;
  tier: string;
  view: Condition['view'];
  fps: number;
  noise: number;
  blur: number;
  stumps: boolean;
  /** Batting: whether the ball was tracked through the hit. */
  ball?: boolean;
};

/** Error in the unit the target is set in: degrees, centimetres, or percent of the true value. */
export function errorInTargetUnit(id: AccuracyId, truth: number, measured: number): number {
  // The shot type is a class, not a measurement: right is 0, wrong is 100, so the mean is the percentage wrong.
  if (id === 'shotClass') return truth === measured ? 0 : 100;
  const unit = ACCURACY_TARGETS[id].unit;
  if (unit === '%') return (Math.abs(measured - truth) / Math.abs(truth)) * 100;
  // Angles on the ground wrap round at 180 degrees: -179 and 179 are 2 degrees apart.
  if (unit === '°') return Math.abs(((measured - truth + 540) % 360) - 180);
  return Math.abs(measured - truth);
}

export const VIEW_YAW: Record<Condition['view'], number> = { 'side-on': 0, behind: 80 };

/** Conditions for validation: every view and frame rate, two noise levels, with and without blur and stumps. */
export function conditionGrid(seeds: number[]): Condition[] {
  const out: Condition[] = [];
  for (const view of ['side-on', 'behind'] as const) {
    for (const fps of [30, 60, 120, 240]) {
      for (const [noise, blur] of [[0.008, 0], [0.015, 0.5], [0.025, 1]] as const) {
        for (const stumps of [true, false]) {
          for (const seed of seeds) out.push({ view, yaw: VIEW_YAW[view], fps, noise, blur, depthRatio: 2.5, stumps, seed });
        }
      }
    }
  }
  return out;
}

/** The conditions the recording guide asks for: the right view for the metric, 60 fps or more, stumps in frame, steady light. */
export function isReference(c: Pick<Row, 'fps' | 'noise' | 'blur' | 'stumps' | 'view' | 'ball'>, id: AccuracyId, ballTracked = true): boolean {
  const t = ACCURACY_TARGETS[id];
  const viewOk = t.view === 'either' || t.view === c.view;
  const fpsOk = c.fps >= (t.minFps ?? 60) && c.fps <= (t.maxFps ?? Infinity);
  // A measure that needs the ball is held to its target only with the ball tracked; ballTracked=false selects the same conditions without it.
  const ballOk = !t.needsBall || (c.ball === true) === ballTracked;
  return viewOk && fpsOk && c.stumps && c.noise <= 0.008 && c.blur === 0 && ballOk;
}

const percentile = (v: number[], p: number) => {
  const s = [...v].sort((a, b) => a - b);
  if (!s.length) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
};

export type Cell = { n: number; mae: number; p95: number; bias: number; coverage: number; shown: number; meanPredicted: number };

export function summarise(rows: Row[]): Cell {
  const errs = rows.map((r) => errorInTargetUnit(r.metric, r.truth, r.measured));
  const signed = rows.map((r) => (r.metric === 'shotClass' ? (r.truth === r.measured ? 0 : 100) : ACCURACY_TARGETS[r.metric].unit === '%' ? ((r.measured - r.truth) / r.truth) * 100 : r.measured - r.truth));
  const covered = rows.filter((r, i) => errs[i] <= r.predicted).length;
  const n = rows.length;
  return {
    n,
    mae: errs.reduce((a, b) => a + b, 0) / Math.max(1, n),
    p95: percentile(errs, 0.95),
    bias: signed.reduce((a, b) => a + b, 0) / Math.max(1, n),
    coverage: covered / Math.max(1, n),
    shown: rows.filter((r) => r.tier === 'value').length / Math.max(1, n),
    meanPredicted: rows.reduce((a, r) => a + r.predicted, 0) / Math.max(1, n),
  };
}

export function groupBy<T>(rows: T[], key: (r: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const r of rows) { const k = key(r); (m.get(k) ?? m.set(k, []).get(k)!).push(r); }
  return m;
}

/**
 * Fits the calibration factor for each metric: the 90th percentile of true error over predicted error at factor 1,
 * so that the stated range holds the truth 90% of the time on the rows given.
 */
export function fitCalibration(rows: Row[], source: Calibration['source']): Calibration {
  const k: Calibration['k'] = {};
  for (const [id, group] of groupBy(rows, (r) => r.metric)) {
    const metric = id as AccuracyId;
    const ratios = group.filter((r) => r.predictedRaw > 0).map((r) => errorInTargetUnit(r.metric, r.truth, r.measured) / r.predictedRaw);
    // Release speed is #204's own range passed through, so there is nothing here to fit.
    if (metric === 'releaseSpeed' || metric === 'shotClass') continue;
    if (ratios.length >= 20) k[id as AccuracyId] = Math.round(percentile(ratios, 0.96) * 100) / 100;
  }
  return { source, k };
}

export type CiCheck = { metric: AccuracyId; mae: number; limit: number; n: number; ok: boolean; /** True when the metric misses its target and is held to a ceiling instead. */ miss: boolean; /** Set for the check on the same conditions without the ball. */ note?: string };

/** The gate CI applies: on the recommended conditions, mean error must stay within 60% of the target. */
export function ciChecks(rows: Row[]): CiCheck[] {
  const out: CiCheck[] = [];
  for (const [id, group] of groupBy(rows, (r) => r.metric)) {
    const metric = id as AccuracyId;
    const target = ACCURACY_TARGETS[metric].target;
    if (target === null) continue;
    const ref = group.filter((r) => isReference(r, metric));
    if (!ref.length) continue;
    const mae = summarise(ref).mae;
    const miss = ACCURACY_TARGETS[metric].knownMiss;
    const limit = miss ? miss.ceiling : CI_SHARE_OF_TARGET * target;
    out.push({ metric, mae, limit, n: ref.length, ok: mae <= limit, miss: !!miss });
    const nb = ACCURACY_TARGETS[metric].needsBall;
    if (nb) {
      const without = group.filter((r) => isReference(r, metric, false));
      if (without.length) { const m = summarise(without).mae; out.push({ metric, mae: m, limit: nb.ceiling, n: without.length, ok: m <= nb.ceiling, miss: true, note: 'without the ball' }); }
    }
  }
  return out;
}

/** A markdown table of the published error for each metric on the recommended conditions, and on all conditions. */
export function accuracyTable(rows: Row[]): string {
  const lines = ['| Metric | Target | Recommended conditions: MAE | P95 | Bias | 90% range holds | Min fps | All conditions: MAE | Range holds (all) | Shown as one number (all) |', '|---|---|---|---|---|---|---|---|---|---|---|'];
  for (const [id, group] of groupBy(rows, (r) => r.metric)) {
    const metric = id as AccuracyId;
    const t = ACCURACY_TARGETS[metric];
    const ref = summarise(group.filter((r) => isReference(r, metric)));
    const all = summarise(group);
    const u = t.unit;
    const f = (v: number) => (Number.isFinite(v) ? v.toFixed(1) : 'n/a');
    lines.push(`| ${t.label} | ≤${t.target}${u} | ${f(ref.mae)}${u} | ${f(ref.p95)}${u} | ${f(ref.bias)}${u} | ${Math.round(ref.coverage * 100)}% | ${t.minFps ?? 60} | ${f(all.mae)}${u} | ${Math.round(all.coverage * 100)}% | ${Math.round(all.shown * 100)}% |`);
  }
  return lines.join('\n');
}

/** Coverage and error per view and frame rate for one metric, so a weak spot can be seen. */
export function cellTable(rows: Row[]): string {
  const lines = ['| Metric | View | fps | n | MAE | P95 | Bias | Range holds |', '|---|---|---|---|---|---|---|---|'];
  const cells = groupBy(rows, (r) => `${r.metric}|${r.view}|${r.fps}`);
  for (const [key, group] of [...cells].sort()) {
    const [metric, view, fps] = key.split('|');
    const c = summarise(group);
    lines.push(`| ${metric} | ${view} | ${fps} | ${c.n} | ${c.mae.toFixed(1)} | ${c.p95.toFixed(1)} | ${c.bias.toFixed(1)} | ${Math.round(c.coverage * 100)}% |`);
  }
  return lines.join('\n');
}

/** Ground-truth CSV: clip_id,metric,truth,unit,view,fps and optionally measured. */
export type TruthRow = { clipId: string; metric: AccuracyId; truth: number; unit: string; view: Condition['view']; fps: number; measured?: number };

export function parseTruthCsv(text: string): TruthRow[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const header = lines[0].split(',').map((h) => h.trim());
  const need = ['clip_id', 'metric', 'truth', 'unit', 'view', 'fps'];
  for (const h of need) if (!header.includes(h)) throw new Error(`Ground-truth CSV is missing the column "${h}".`);
  const col = (cells: string[], name: string) => cells[header.indexOf(name)]?.trim();
  return lines.slice(1).map((line, i) => {
    const cells = line.split(',');
    const metric = col(cells, 'metric') as AccuracyId;
    if (!(metric in ACCURACY_TARGETS)) throw new Error(`Row ${i + 2}: unknown metric "${metric}".`);
    const view = col(cells, 'view') as Condition['view'];
    if (view !== 'side-on' && view !== 'behind') throw new Error(`Row ${i + 2}: view must be side-on or behind.`);
    const truth = Number(col(cells, 'truth'));
    const fps = Number(col(cells, 'fps'));
    if (!Number.isFinite(truth) || !Number.isFinite(fps)) throw new Error(`Row ${i + 2}: truth and fps must be numbers.`);
    const mRaw = header.includes('measured') ? col(cells, 'measured') : '';
    return { clipId: col(cells, 'clip_id'), metric, truth, unit: col(cells, 'unit'), view, fps, measured: mRaw ? Number(mRaw) : undefined };
  });
}
