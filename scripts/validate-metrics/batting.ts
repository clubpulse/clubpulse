import { makeBatClip } from '../../src/__tests__/helpers/batter-synth';
import { measureBatting, type BattingEvents } from '../../src/lib/accuracy/batting';
import { CALIBRATION, type Calibration } from '../../src/lib/accuracy/calibration';
import { ACCURACY_TARGETS, type AccuracyId } from '../../src/lib/accuracy/targets';
import type { Condition, Row } from './lib';

/** Small deterministic generator so the simulated scale error repeats. */
function lcg(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return { next, gauss: () => { let u = 0; for (let i = 0; i < 6; i++) u += next(); return (u - 3) * Math.SQRT2; } };
}

/**
 * How the synthetic innings are rendered, set from the command line. `legacy` repeats the right-handed single-plane scenes
 * the first batting report used (and scores the face tilt as the lean of the stick, as it did then).
 */
export const RUN: { legacy: boolean; hand?: 'right' | 'left'; shutter?: number; ball?: boolean | 'seed'; noBlade?: boolean } = { legacy: false, ball: 'seed' };

export type EventRow = { event: keyof BattingEvents; fps: number; error: number; reference: boolean; view: Condition['view']; noise: number; blur: number; stumps: boolean };
/** Event timing errors from the last runs, in frames, for the events table. Filled as a side effect of `runBattingCase`. */
export const EVENT_ROWS: EventRow[] = [];

/** Renders one innings under one condition, measures it, and returns a row per metric. */
export function runBattingCase(c: Condition, calibration: Calibration = CALIBRATION): Row[] {
  const rnd = lcg(Math.round(c.seed * 7919 + c.fps * 31 + c.noise * 10000 + c.blur * 97 + (c.stumps ? 13 : 0) + (c.view === 'behind' ? 5 : 0)));
  // By default the ball is tracked on every other seed, so both the with-ball and without-ball conditions are measured.
  const ball = RUN.ball === 'seed' ? c.seed % 2 === 0 : RUN.ball === true;
  const { clip, truth } = makeBatClip({
    fps: c.fps, seed: c.seed, noise: c.noise, blur: c.blur, depthNoiseRatio: c.depthRatio, yaw: c.yaw, eventPhase: rnd.next(), modelScale: 1 + rnd.gauss() * 0.02,
    extended: !RUN.legacy, hand: RUN.hand, shutter: RUN.shutter, ball: ball, noBlade: RUN.noBlade,
  });
  const result = measureBatting({ ...clip, stumps: c.stumps ? { pitchPx: truth.pitchPx, creasePx: truth.creasePx } : null }, calibration);
  if (!result.ok) return [];
  const clipId = `bat-${ball ? 'ball' : 'noball'}-${c.view}-${c.fps}-${c.noise}-${c.blur}-${c.stumps ? 's' : 'n'}-${c.seed}`;
  const reference = c.fps >= 60 && c.noise <= 0.008 && c.blur === 0 && c.stumps;
  for (const [event, at] of Object.entries(result.events) as [keyof BattingEvents, number | null][]) {
    const t = (truth.eventFrames as Record<string, number>)[event];
    if (at === null || t === undefined) continue;
    EVENT_ROWS.push({ event, fps: c.fps, error: Math.abs(at - t), reference, view: c.view, noise: c.noise, blur: c.blur, stumps: c.stumps });
  }
  const rows: Row[] = [];
  for (const [id, m] of Object.entries(result.measures)) {
    const t = id === 'batFaceTilt' && RUN.legacy ? truth.metrics.batStickLean : truth.metrics[id];
    // A refused bat measure has no number to compare; it is counted as withheld, not as an error.
    if (t === undefined || !m || !Number.isFinite(m.raw)) continue;
    const k = calibration.k[id as AccuracyId] ?? 1;
    rows.push({
      clipId, metric: id as AccuracyId, truth: t, measured: m.raw, predicted: m.error, predictedRaw: m.error / k,
      tier: m.tier, view: c.view, fps: c.fps, noise: c.noise, blur: c.blur, stumps: c.stumps, ball,
    });
  }
  return rows;
}

export const BATTING_IDS = (Object.keys(ACCURACY_TARGETS) as AccuracyId[]).filter((id) => ACCURACY_TARGETS[id].measured && ACCURACY_TARGETS[id].sport === 'batting');

/** The events table: mean and 90th-percentile timing error in frames, per event and frame rate, on the recommended conditions. */
export function eventTable(rows: EventRow[] = EVENT_ROWS): string {
  const pct = (v: number[], p: number) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
  const lines = ['| Event | fps | n | Mean error (frames) | P90 (frames) | Within 1 frame |', '|---|---|---|---|---|---|'];
  const keys = new Set(rows.filter((r) => r.reference && r.view === 'side-on').map((r) => `${r.event}|${r.fps}`));
  for (const key of [...keys].sort()) {
    const [event, fps] = key.split('|');
    const g = rows.filter((r) => r.reference && r.view === 'side-on' && r.event === event && String(r.fps) === fps);
    const errs = g.map((r) => r.error);
    lines.push(`| ${event} | ${fps} | ${g.length} | ${(errs.reduce((a, b) => a + b, 0) / errs.length).toFixed(2)} | ${pct(errs, 0.9).toFixed(2)} | ${Math.round((errs.filter((e) => e <= 1).length / errs.length) * 100)}% |`);
  }
  return lines.join('\n');
}
