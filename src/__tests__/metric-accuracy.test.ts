/** @jest-environment node */
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { makeClip } from './helpers/bowler-synth';
import { CALIBRATION } from '../lib/accuracy/calibration';
import { estimateCamera, scaleFactor, PITCH_METRES, CREASE_METRES } from '../lib/accuracy/camera';
import { describe as describeMeasure } from '../lib/accuracy/describe';
import { fitHinge, kinkValue, rtsSmooth } from '../lib/accuracy/filters';
import { gate } from '../lib/accuracy/gate';
import { boneLengths, constrainLimbs, BONES } from '../lib/accuracy/limbs';
import { measureClip } from '../lib/accuracy/measure';
import { precheck, recordingGuide } from '../lib/accuracy/precheck';
import { ACCURACY_IDS, ACCURACY_TARGETS } from '../lib/accuracy/targets';
import { jointAngleSigma } from '../lib/accuracy/uncertainty';
import { MetricReadout } from '../components/accuracy/MetricReadout';
import { runBowlingCase } from '../../scripts/validate-metrics/bowling';
import { ciChecks, conditionGrid, errorInTargetUnit, groupBy, parseTruthCsv, summarise } from '../../scripts/validate-metrics/lib';

function gauss(seed: number) {
  let s = seed >>> 0;
  const u = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  return () => { let t = 0; for (let i = 0; i < 6; i++) t += u(); return (t - 3) * Math.SQRT2; };
}

describe('targets', () => {
  it('holds the brief\'s targets and marks line and length as not measured', () => {
    expect(ACCURACY_TARGETS.frontKneeAtRelease.target).toBe(4);
    expect(ACCURACY_TARGETS.hipShoulderSeparation.target).toBe(7);
    expect(ACCURACY_TARGETS.counterRotation.target).toBe(7);
    expect(ACCURACY_TARGETS.releaseHeight).toMatchObject({ target: 4, unit: 'cm' });
    expect(ACCURACY_TARGETS.strideLength).toMatchObject({ target: 5, unit: '%' });
    expect(ACCURACY_TARGETS.approachSpeed).toMatchObject({ target: 5, unit: '%' });
    expect(ACCURACY_TARGETS.releaseSpeed).toMatchObject({ target: 5, unit: '%' });
    expect(ACCURACY_TARGETS.line).toMatchObject({ target: null, measured: false });
    expect(ACCURACY_TARGETS.length).toMatchObject({ target: null, measured: false });
    for (const id of ACCURACY_IDS) expect(ACCURACY_TARGETS[id].label.length).toBeGreaterThan(3);
  });
});

describe('gate', () => {
  it('shows one value within target, a range up to three times it, and nothing past that', () => {
    expect(gate('frontKneeAtRelease', 3.9, 'jitter').tier).toBe('value');
    expect(gate('frontKneeAtRelease', 4.1, 'view')).toMatchObject({ tier: 'range' });
    expect(gate('frontKneeAtRelease', 4.1, 'view').reason).toMatch(/camera angle/i);
    expect(gate('frontKneeAtRelease', 12.1, 'jitter').tier).toBe('withheld');
  });
  it('never shows a measure that has no target', () => {
    expect(gate('line', 0, 'jitter').tier).toBe('withheld');
    expect(gate('frontKneeAtRelease', NaN, 'jitter').tier).toBe('withheld');
  });
});

describe('filters', () => {
  it('smooths noise but keeps a sharp peak', () => {
    const g = gauss(3);
    const n = 120, dt = 1 / 120;
    const truth = [...Array(n)].map((_, i) => 1 + 0.4 * Math.exp(-((((i - 60) * dt) / 0.02) ** 2)));
    const noisy = truth.map((v) => v + g() * 0.01);
    const out = rtsSmooth(noisy, dt, 0.01);
    const rms = (a: number[]) => Math.sqrt(a.reduce((s, v, i) => s + (v - truth[i]) ** 2, 0) / n);
    expect(rms(out)).toBeLessThan(rms(noisy) * 0.8);
    expect(Math.max(...out)).toBeGreaterThan(1.3); // a 0.4 m peak is not flattened away
  });
  it('finds a landing between frames', () => {
    const h = [...Array(40)].map((_, i) => Math.max(0, 0.3 - 0.05 * (i - 10)) * (i < 16.4 ? 1 : 0) + (i >= 16.4 ? 0 : 0));
    const series = [...Array(40)].map((_, i) => (i < 16.4 ? 0.3 - 0.05 * (i - 10.4) : 0.0) + 0.5);
    void h;
    const fit = fitHinge(series.map((v, i) => (i < 16.4 ? v : 0.5 + 0.0001 * i)), 8, 24)!;
    expect(Math.abs(fit.time - 16.4)).toBeLessThan(0.3);
  });
  it('reads the value at a corner without being pulled off it', () => {
    const at = 20.4;
    const v = [...Array(40)].map((_, i) => (i < at ? 150 - 6 * (i - at) : 150 + 1 * (i - at)));
    expect(kinkValue(v, at, 4)!.value).toBeCloseTo(150, 5);
  });
});

describe('camera', () => {
  it('recovers the angle and scale from the pitch and crease lines', () => {
    for (const yaw of [0, 30, 60, 80]) {
      const r = (yaw * Math.PI) / 180;
      const px = 220;
      const cam = estimateCamera({ pitchPx: PITCH_METRES * Math.cos(r) * px, creasePx: CREASE_METRES * Math.sin(r) * px })!;
      expect(cam.yawDegrees).toBeCloseTo(yaw, 3);
      expect(cam.metresPerPixel).toBeCloseTo(1 / px, 6);
    }
    expect(estimateCamera(null)).toBeNull();
  });
  it('corrects the size of the skeleton from the trunk and the stumps', () => {
    const { clip, truth } = makeClip({}, { fps: 60, seed: 2, noise: 0, modelScale: 1.05 });
    const s = scaleFactor(clip.frames, clip.hipTrack!.trunkPx, truth.metresPerPx);
    expect(s).toBeCloseTo(1 / 1.05, 2);
    expect(scaleFactor(clip.frames, undefined, undefined)).toBe(1);
  });
});

describe('limbs', () => {
  it('pulls bones back to the player\'s own length, mostly by moving knees and ankles', () => {
    const { clip } = makeClip({}, { fps: 60, seed: 4, noise: 0.03 });
    const lengths = boneLengths(clip.frames, clip.frames.map(() => true));
    const fixed = constrainLimbs(clip.frames, lengths, 6);
    const spread = (frames: typeof clip.frames) => {
      const rel: number[] = [];
      BONES.forEach(([a, b], k) => frames.forEach((f) => rel.push(Math.abs(Math.hypot(f[a][0] - f[b][0], f[a][1] - f[b][1], f[a][2] - f[b][2]) - lengths[k]) / lengths[k])));
      return rel.reduce((s, v) => s + v, 0) / rel.length;
    };
    expect(spread(fixed)).toBeLessThan(spread(clip.frames) * 0.4);
  });
});

describe('uncertainty', () => {
  const hip: [number, number, number] = [0, 0.5, 0], knee: [number, number, number] = [0, 0, 0.0], ankle: [number, number, number] = [0, -0.5, 0];
  it('is worse for a bend in the depth direction than for one across the picture', () => {
    const s = { xy: 0.01, z: 0.03 };
    const across = jointAngleSigma(hip, [0.1, 0, 0], ankle, s); // bends in the picture plane
    const toward = jointAngleSigma(hip, [0, 0, 0.1], ankle, s); // bends toward the lens
    expect(toward.sigma).toBeGreaterThan(across.sigma * 1.5);
    expect(toward.depthShare).toBeGreaterThan(0.5);
    expect(across.depthShare).toBeLessThan(0.3);
    void knee;
  });
});

describe('precheck', () => {
  const side = { pitchPx: PITCH_METRES * 220, creasePx: 0 };
  it('passes a good side-on clip at 120 fps with stumps for the side-on measures', () => {
    const r = precheck({ fps: 120, stumps: { pitchPx: side.pitchPx, creasePx: 10 } });
    expect(r.warnings.find((w) => w.code === 'low-fps')).toBeUndefined();
    expect(r.warnings.find((w) => w.code === 'no-stumps')).toBeUndefined();
    // Behind-view measures are flagged from a side-on clip.
    expect(r.warnings.find((w) => w.code === 'wrong-view')!.metrics).toContain('hipShoulderSeparation');
  });
  it('warns about frame rate, missing stumps and low coverage', () => {
    const r = precheck({ fps: 30, stumps: null, coverage: 0.5 });
    expect(r.ok).toBe(false);
    const codes = r.warnings.map((w) => w.code);
    expect(codes).toEqual(expect.arrayContaining(['low-fps', 'low-fps-fine', 'no-stumps', 'low-coverage']));
    expect(r.warnings.find((w) => w.code === 'no-stumps')!.metrics).toEqual(expect.arrayContaining(['releaseHeight', 'strideLength', 'approachSpeed']));
  });
  it('gives a recording guide row for every measured metric', () => {
    const g = recordingGuide('bowling');
    expect(g.map((x) => x.id)).toEqual(expect.arrayContaining(['frontKneeAtFootContact', 'releaseHeight']));
    expect(g.find((x) => x.id === 'frontKneeAtFootContact')!.minFps).toBe(120);
    expect(g.every((x) => x.why.length > 10)).toBe(true);
  });
});

describe('measureClip', () => {
  it('refuses clips it cannot read', () => {
    const { clip } = makeClip({}, { fps: 60, seed: 1, coverage: 0.4 });
    expect(measureClip(clip)).toMatchObject({ ok: false });
  });
  it('measures a clean side-on clip close to the truth and shows values', () => {
    const { clip, truth } = makeClip({}, { fps: 120, seed: 11, noise: 0.006, depthNoiseRatio: 2.5, eventPhase: 0.3 });
    const r = measureClip({ ...clip, stumps: { pitchPx: truth.pitchPx, creasePx: truth.creasePx } }, CALIBRATION);
    if (!r.ok) throw new Error(r.reason);
    const m = r.measures;
    expect(Math.abs(m.frontKneeAtRelease!.raw - truth.metrics.frontKneeAtRelease)).toBeLessThan(3);
    expect(Math.abs(m.releaseHeight!.raw - truth.metrics.releaseHeight)).toBeLessThan(3);
    expect(Math.abs(m.strideLength!.raw - truth.metrics.strideLength) / truth.metrics.strideLength).toBeLessThan(0.05);
    expect(Math.abs(m.approachSpeed!.raw - truth.metrics.approachSpeed) / truth.metrics.approachSpeed).toBeLessThan(0.03);
    expect(m.releaseHeight!.tier).toBe('value');
  });
  it('withholds run-up speed with no stumps, because the camera angle is unknown', () => {
    const { clip } = makeClip({}, { fps: 120, seed: 11, noise: 0.006, yaw: 40 });
    const r = measureClip({ ...clip, stumps: null }, CALIBRATION);
    if (!r.ok) throw new Error(r.reason);
    expect(r.measures.approachSpeed!.tier).toBe('withheld');
    expect(r.measures.approachSpeed!.value).toBeNull();
    expect(r.measures.approachSpeed!.reason).toMatch(/stumps/i);
    expect(measureClip({ ...clip, stumps: null }, CALIBRATION)).toMatchObject({ ok: true });
  });
  it('widens the error where frames are low confidence', () => {
    const base = makeClip({}, { fps: 120, seed: 21, noise: 0.008 });
    const hidden = makeClip({}, { fps: 120, seed: 21, noise: 0.008, occlude: ['frontFootContact'] });
    const stumps = { pitchPx: base.truth.pitchPx, creasePx: base.truth.creasePx };
    const a = measureClip({ ...base.clip, stumps }, CALIBRATION);
    const b = measureClip({ ...hidden.clip, stumps }, CALIBRATION);
    if (!a.ok || !b.ok) throw new Error('unreadable');
    expect(b.measures.frontKneeAtFootContact!.error).toBeGreaterThan(a.measures.frontKneeAtFootContact!.error * 1.2);
  });
  it('gives a wider error at a low frame rate', () => {
    const lo = makeClip({}, { fps: 30, seed: 5, noise: 0.008 });
    const hi = makeClip({}, { fps: 120, seed: 5, noise: 0.008 });
    const f = (c: typeof lo) => { const r = measureClip({ ...c.clip, stumps: { pitchPx: c.truth.pitchPx, creasePx: c.truth.creasePx } }, CALIBRATION); if (!r.ok) throw new Error(r.reason); return r.measures.frontKneeAtFootContact!.error; };
    expect(f(lo)).toBeGreaterThan(f(hi));
  });
});

describe('validation harness (synthetic)', () => {
  jest.setTimeout(240000);
  const rows = conditionGrid([2001, 2002, 2003, 2004]).flatMap((c) => runBowlingCase(c, CALIBRATION));

  it('keeps error at or under 60% of target on the recommended conditions', () => {
    const checks = ciChecks(rows);
    expect(checks.length).toBeGreaterThanOrEqual(9);
    const failing = checks.filter((c) => !c.ok).map((c) => `${c.metric}: ${c.mae.toFixed(2)} > ${c.limit.toFixed(2)}`);
    expect(failing).toEqual([]);
  });
  it('states a range that holds the truth about 90% of the time, over all conditions', () => {
    for (const [id, group] of groupBy(rows, (r) => r.metric)) {
      const c = summarise(group);
      expect({ id, ok: c.coverage >= 0.85 }).toEqual({ id, ok: true });
    }
  });
  it('shows a single number only when the predicted error is within target', () => {
    for (const r of rows) {
      const t = ACCURACY_TARGETS[r.metric].target!;
      if (r.tier === 'value') expect(r.predicted).toBeLessThanOrEqual(t + 1e-9);
      if (r.tier === 'range') expect(r.predicted).toBeGreaterThan(t);
      if (r.tier === 'withheld') expect(r.predicted).toBeGreaterThan(3 * t);
    }
  });
  it('is right about when it is right: values shown have smaller error than ranges', () => {
    const shown = rows.filter((r) => r.tier === 'value').map((r) => errorInTargetUnit(r.metric, r.truth, r.measured) / ACCURACY_TARGETS[r.metric].target!);
    const hidden = rows.filter((r) => r.tier !== 'value').map((r) => errorInTargetUnit(r.metric, r.truth, r.measured) / ACCURACY_TARGETS[r.metric].target!);
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(mean(shown)).toBeLessThan(mean(hidden));
  });
});

describe('describe and the readout', () => {
  const base = { id: 'frontKneeAtRelease' as const, valueUnit: '°', raw: 151.234, frame: 10, source: 'jitter' as const };
  it('shows value ± error only for the value tier', () => {
    const r = describeMeasure('frontKneeAtRelease', { ...base, value: 151.2, halfWidth: 2.4, error: 2.4, tier: 'value', reason: null });
    expect(r.headline).toBe('151° ± 2°');
    expect(r.badge).toBe('confident');
  });
  it('shows a range and the reason past the target', () => {
    const r = describeMeasure('frontKneeAtRelease', { ...base, value: 151.2, halfWidth: 6, error: 6, tier: 'range', reason: 'The camera angle hides this measure.' });
    expect(r.headline).toBe('145 to 157°');
    expect(r.badge).toBe('range');
    expect(r.reason).toMatch(/camera/);
  });
  it('shows no number when withheld, and never the raw measurement', () => {
    const r = describeMeasure('frontKneeAtRelease', { ...base, value: null, halfWidth: 20, error: 20, tier: 'withheld', reason: 'Motion blur at this moment.' });
    expect(r.headline).toBeNull();
    const html = renderToStaticMarkup(createElement(MetricReadout, { id: 'frontKneeAtRelease', measure: { ...base, value: null, halfWidth: 20, error: 20, tier: 'withheld', reason: 'Motion blur at this moment.' } }));
    expect(html).not.toContain('151');
    expect(html).toContain('Not shown');
    expect(html).toContain('Estimate from phone video');
  });
  it('explains each metric in plain English', () => {
    const html = renderToStaticMarkup(createElement(MetricReadout, { id: 'counterRotation', measure: undefined }));
    expect(html).toContain('What this means');
    expect(html).toMatch(/coach/);
  });
});

describe('ground-truth CSV', () => {
  it('reads the columns and rejects bad rows', () => {
    const csv = 'clip_id,metric,truth,unit,view,fps,measured\nc1,frontKneeAtRelease,152.5,deg,side-on,120,150.1\nc2,releaseHeight,208,cm,side-on,60,\n';
    const rows = parseTruthCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ clipId: 'c1', truth: 152.5, measured: 150.1 });
    expect(rows[1].measured).toBeUndefined();
    expect(() => parseTruthCsv('clip_id,metric\nc1,x\n')).toThrow(/missing the column/);
    expect(() => parseTruthCsv('clip_id,metric,truth,unit,view,fps\nc1,nope,1,deg,side-on,60\n')).toThrow(/unknown metric/);
    expect(() => parseTruthCsv('clip_id,metric,truth,unit,view,fps\nc1,releaseHeight,1,cm,top,60\n')).toThrow(/view must be/);
  });
});
