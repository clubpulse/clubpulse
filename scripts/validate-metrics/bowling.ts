import { makeClip } from '../../src/__tests__/helpers/bowler-synth';
import { CALIBRATION, type Calibration } from '../../src/lib/accuracy/calibration';
import { measureClip } from '../../src/lib/accuracy/measure';
import { ACCURACY_TARGETS, type AccuracyId } from '../../src/lib/accuracy/targets';
import type { Condition, Row } from './lib';

/** Small deterministic generator so the speed simulation repeats. */
function lcg(seed: number) {
  let s = (seed * 2654435761) >>> 0;
  const next = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return { next, gauss: () => { let u = 0; for (let i = 0; i < 6; i++) u += next(); return (u - 3) * Math.SQRT2; } };
}

/** Renders one bowler under one condition, measures it, and returns a row per metric. */
export function runBowlingCase(c: Condition, calibration: Calibration = CALIBRATION): Row[] {
  const rnd = lcg(Math.round(c.seed * 7919 + c.fps * 31 + c.noise * 10000 + c.blur * 97 + (c.stumps ? 13 : 0) + (c.view === "behind" ? 5 : 0)));
  // Release speed is not from the pose model. It is #204's ball-track range, simulated here with 2% error one sigma.
  const trueKph = 70 + rnd.next() * 60;
  const sigma = 0.02;
  const measuredKph = trueKph * (1 + rnd.gauss() * sigma);
  const speed = { kph: measuredKph, low: measuredKph * (1 - 1.96 * sigma), high: measuredKph * (1 + 1.96 * sigma), confidence: 'high' as const };
  const { clip, truth } = makeClip({}, {
    fps: c.fps, seed: c.seed, noise: c.noise, blur: c.blur, depthNoiseRatio: c.depthRatio, yaw: c.yaw,
    eventPhase: rnd.next(), speed, modelScale: 1 + rnd.gauss() * 0.02,
  });
  const result = measureClip({ ...clip, stumps: c.stumps ? { pitchPx: truth.pitchPx, creasePx: truth.creasePx } : null }, calibration);
  if (!result.ok) return [];
  const rows: Row[] = [];
  const truths: Record<string, number> = { ...truth.metrics, releaseSpeed: trueKph };
  for (const [id, m] of Object.entries(result.measures)) {
    const t = truths[id];
    if (t === undefined || !m) continue;
    const k = calibration.k[id as AccuracyId] ?? 1;
    rows.push({
      clipId: `bowl-${c.view}-${c.fps}-${c.noise}-${c.blur}-${c.stumps ? 's' : 'n'}-${c.seed}`,
      metric: id as AccuracyId, truth: t, measured: m.raw, predicted: m.error, predictedRaw: m.error / k,
      tier: m.tier, view: c.view, fps: c.fps, noise: c.noise, blur: c.blur, stumps: c.stumps,
    });
  }
  return rows;
}

export const BOWLING_IDS = (Object.keys(ACCURACY_TARGETS) as AccuracyId[]).filter((id) => ACCURACY_TARGETS[id].measured && ACCURACY_TARGETS[id].sport === 'bowling');
