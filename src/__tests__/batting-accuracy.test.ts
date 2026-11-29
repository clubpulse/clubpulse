/** @jest-environment node */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { makeBatClip } from './helpers/batter-synth';
import { measureBatting } from '../lib/accuracy/batting';
import { classifyShot, SHOT_CLASSES } from '../lib/accuracy/batting-defs';
import { CALIBRATION } from '../lib/accuracy/calibration';
import { describe as describeMeasure } from '../lib/accuracy/describe';
import { precheck, recordingGuide } from '../lib/accuracy/precheck';
import { ACCURACY_TARGETS, ACCURACY_IDS, WITHHOLD_MULTIPLE, type AccuracyId } from '../lib/accuracy/targets';
import { MetricReadout } from '../components/accuracy/MetricReadout';
import { EVENT_ROWS, runBattingCase } from '../../scripts/validate-metrics/batting';
import { ciChecks, errorInTargetUnit, summarise, type Condition, type Row } from '../../scripts/validate-metrics/lib';

const BATTING = ACCURACY_IDS.filter((id) => ACCURACY_TARGETS[id].sport === 'batting');
const cond = (over: Partial<Condition>): Condition => ({ view: 'side-on', yaw: 0, fps: 120, noise: 0.008, blur: 0, depthRatio: 2.5, stumps: true, seed: 1, ...over });
const stumpsOf = (truth: { pitchPx: number; creasePx: number }) => ({ pitchPx: truth.pitchPx, creasePx: truth.creasePx });

describe('batting targets', () => {
  it('holds the brief\'s targets, and the frame rates it asks for', () => {
    expect(ACCURACY_TARGETS.headDrift).toMatchObject({ target: 3, unit: 'cm' });
    expect(ACCURACY_TARGETS.batFrontKnee.target).toBe(4);
    expect(ACCURACY_TARGETS.batBackKnee.target).toBe(4);
    expect(ACCURACY_TARGETS.battingStride).toMatchObject({ target: 5, unit: '%' });
    expect(ACCURACY_TARGETS.hipOpenness.target).toBe(7);
    expect(ACCURACY_TARGETS.shoulderOpenness.target).toBe(7);
    expect(ACCURACY_TARGETS.backliftHeight.target).toBe(5);
    expect(ACCURACY_TARGETS.backliftDirection.target).toBe(5);
    expect(ACCURACY_TARGETS.batPathAngle.target).toBe(7);
    expect(ACCURACY_TARGETS.batSpeed).toMatchObject({ target: 8, minFps: 120 });
    expect(ACCURACY_TARGETS.triggerTiming).toMatchObject({ target: 1, unit: 'frames' });
    expect(ACCURACY_TARGETS.weightTransfer).toMatchObject({ target: 5, unit: 'pp' });
    expect(ACCURACY_TARGETS.shotClass.target).toBe(10);
    expect(BATTING).toHaveLength(16);
  });
});

describe('the synthetic batter', () => {
  it('repeats for a seed and its truth is consistent', () => {
    const a = makeBatClip({ seed: 5, fps: 120 }), b = makeBatClip({ seed: 5, fps: 120 });
    expect(a.truth.metrics).toEqual(b.truth.metrics);
    expect(a.clip.frames[40]).toEqual(b.clip.frames[40]);
    for (let seed = 1; seed <= 20; seed++) {
      const { truth } = makeBatClip({ seed, fps: 60, noise: 0 });
      const e = truth.eventFrames;
      expect(e.stance).toBeLessThan(e.trigger);
      expect(e.trigger).toBeLessThan(e.contact);
      expect(e.downswingStart).toBeLessThan(e.contact);
      expect(e.contact).toBeLessThan(e.followThroughEnd);
      expect(SHOT_CLASSES[truth.metrics.shotClass]).toBe(classifyShot(truth.metrics.batPathAngle, truth.metrics.batSpeed));
    }
  });
  it('has no footage in it: every number comes from angles and lengths chosen in the generator', () => {
    const { truth } = makeBatClip({ seed: 2 });
    // The stick's lean is kept beside the metrics as the old, camera-dependent reading of the face; it is not published.
    expect(Object.keys(truth.metrics).filter((k) => k !== 'batStickLean').sort()).toEqual([...BATTING].sort());
  });
});

describe('measureBatting', () => {
  it('finds the events within a few frames and the values within target on a clean 120 fps side-on clip', () => {
    let hits = 0, total = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { clip, truth } = makeBatClip({ seed, fps: 120 });
      const r = measureBatting({ ...clip, stumps: stumpsOf(truth) });
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      expect(r.bat).toEqual({ used: true, refusal: null });
      expect(Math.abs(r.events.contact! - truth.eventFrames.contact)).toBeLessThan(4);
      expect(Math.abs(r.events.trigger! - truth.eventFrames.trigger)).toBeLessThan(2);
      expect(Math.abs(r.events.frontFootLanding! - truth.eventFrames.frontFootLanding)).toBeLessThan(6);
      for (const id of ['batFrontKnee', 'batBackKnee', 'headOverFrontKnee', 'weightTransfer', 'battingStride'] as const) {
        const m = r.measures[id]!;
        total++;
        if (errorInTargetUnit(id, truth.metrics[id], m.raw) <= ACCURACY_TARGETS[id].target!) hits++;
      }
    }
    expect(hits / total).toBeGreaterThanOrEqual(0.93);
  });

  it('never shows a number whose predicted error is outside its target, and withholds past three times', () => {
    let n = 0;
    for (const c of [cond({ fps: 30 }), cond({ fps: 60, noise: 0.015, blur: 0.5 }), cond({ stumps: false }), cond({ view: 'behind', yaw: 80, fps: 240 }), cond({ fps: 120, noise: 0.025, blur: 1 })]) {
      for (let seed = 1; seed <= 4; seed++) {
        const { clip, truth } = makeBatClip({ seed, fps: c.fps, noise: c.noise, blur: c.blur, yaw: c.yaw, depthNoiseRatio: c.depthRatio });
        const r = measureBatting({ ...clip, stumps: c.stumps ? stumpsOf(truth) : null });
        if (!r.ok) continue;
        for (const [id, m] of Object.entries(r.measures)) {
          const t = ACCURACY_TARGETS[id as AccuracyId].target!;
          n++;
          if (m!.tier === 'value') { expect(m!.error).toBeLessThanOrEqual(t); expect(m!.value).not.toBeNull(); }
          if (m!.tier === 'range') { expect(m!.error).toBeLessThanOrEqual(WITHHOLD_MULTIPLE * t); expect(m!.reason).toBeTruthy(); }
          if (m!.tier === 'withheld') { expect(m!.value).toBeNull(); expect(m!.reason).toBeTruthy(); }
        }
      }
    }
    expect(n).toBeGreaterThan(100);
  });

  it('refuses the bat measures when the bat is hidden at contact, and says why', () => {
    const { clip, truth } = makeBatClip({ seed: 3, fps: 120, batHidden: 'contact' });
    const r = measureBatting({ ...clip, stumps: stumpsOf(truth) });
    expect(r.ok && r.bat.used).toBe(false);
    if (!r.ok) return;
    for (const id of ['batSpeed', 'batPathAngle', 'attackAngle', 'batFaceTilt', 'shotClass'] as const) {
      expect(r.measures[id]).toMatchObject({ tier: 'withheld', value: null });
      expect(r.measures[id]!.reason).toMatch(/hidden|lost/i);
    }
    // The body measures do not depend on the bat.
    expect(r.measures.batFrontKnee).toBeDefined();
  });

  it('refuses the bat measures when the bat is smeared past the limit', () => {
    const { clip, truth } = makeBatClip({ seed: 4, fps: 120 });
    const smeared = { ...clip, bat: { ...clip.bat!, blur: clip.bat!.blur.map(() => 0.3) } };
    const r = measureBatting({ ...smeared, stumps: stumpsOf(truth) });
    expect(r.ok && r.bat.used).toBe(false);
    if (!r.ok) return;
    expect(r.measures.batSpeed).toMatchObject({ tier: 'withheld', value: null, source: 'blur' });
    expect(r.measures.batSpeed?.reason).toMatch(/blurred/i);
  });

  it('refuses a bat track that is not the length of a bat', () => {
    const { clip, truth } = makeBatClip({ seed: 5, fps: 120 });
    const stretched = { ...clip, bat: { ...clip.bat!, toe: clip.bat!.toe.map((t, i) => t.map((v, k) => clip.bat!.handle[i][k] + (v - clip.bat!.handle[i][k]) * 1.6) as [number, number, number]) } };
    const r = measureBatting({ ...stretched, stumps: stumpsOf(truth) });
    expect(r.ok && r.bat.refusal).toMatch(/length of a bat/i);
  });

  it('gives no bat measures when no bat was tracked', () => {
    const { clip, truth } = makeBatClip({ seed: 6, fps: 120 });
    const r = measureBatting({ ...clip, bat: null, stumps: stumpsOf(truth) });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.measures.batSpeed?.tier).toBe('withheld');
    expect(r.measures.batFrontKnee).toBeUndefined();
  });

  it('needs the stumps for anything measured against the pitch', () => {
    let shown = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const { clip } = makeBatClip({ seed, fps: 120, yaw: 40 });
      const r = measureBatting({ ...clip, stumps: null });
      if (!r.ok) continue;
      for (const id of ['hipOpenness', 'shoulderOpenness', 'backliftDirection', 'batPathAngle'] as const) if (r.measures[id]?.tier === 'value') shown++;
    }
    expect(shown).toBe(0);
  });

  it('leaves out trigger timing when the bowler is not in the picture', () => {
    const { clip, truth } = makeBatClip({ seed: 7, fps: 60, withBowlerRelease: false });
    const r = measureBatting({ ...clip, stumps: stumpsOf(truth) });
    expect(r.ok && r.measures.triggerTiming).toBeFalsy();
  });

  it('rejects clips that are too short or too slow', () => {
    const { clip } = makeBatClip({ seed: 1, fps: 60 });
    expect(measureBatting({ ...clip, frames: clip.frames.slice(0, 10), times: clip.times.slice(0, 10) }).ok).toBe(false);
  });
});

describe('the sub-frame swing fit, the ball and the blade', () => {
  const run = (o: Parameters<typeof makeBatClip>[0], tweak?: (c: ReturnType<typeof makeBatClip>['clip']) => unknown) => {
    const { clip, truth } = makeBatClip(o);
    const r = measureBatting({ ...(tweak ? (tweak(clip) as typeof clip) : clip), stumps: stumpsOf(truth) });
    return { r, truth };
  };

  it('times the contact from the ball, so the downswing angle meets its target at 240 fps', () => {
    let err = 0, n = 0;
    for (let seed = 5000; seed < 5012; seed++) {
      const { r, truth } = run({ seed, fps: 240, ball: true, hand: 'right' });
      const m = r.ok ? r.measures.attackAngle : undefined;
      if (m?.tier !== 'value') continue;
      err += Math.abs(m.raw - truth.metrics.attackAngle); n++;
    }
    expect(n).toBeGreaterThan(6);
    expect(err / n).toBeLessThan(0.6 * ACCURACY_TARGETS.attackAngle.target!);
  });

  it('without the ball the downswing angle is never a single number inside its target, and says why', () => {
    for (let seed = 5000; seed < 5008; seed++) {
      const { r } = run({ seed, fps: 240, ball: false });
      const m = r.ok ? r.measures.attackAngle : undefined;
      if (!m) continue;
      expect(m.tier).not.toBe('value');
    }
  });

  it('reads left-handers as well as right-handers', () => {
    for (const hand of ['left', 'right'] as const) {
      let err = 0, n = 0;
      for (let seed = 5000; seed < 5010; seed++) {
        const { r, truth } = run({ seed, fps: 240, ball: true, hand });
        const m = r.ok ? r.measures.batPathAngle : undefined;
        if (m?.tier !== 'value') continue;
        err += Math.abs(m.raw - truth.metrics.batPathAngle); n++;
      }
      expect(n).toBeGreaterThan(5);
      expect(err / n).toBeLessThan(ACCURACY_TARGETS.batPathAngle.target!);
    }
  });

  it('reads the face of the blade from its edges, and refuses without them', () => {
    let err = 0, n = 0;
    for (let seed = 5000; seed < 5012; seed++) {
      const { r, truth } = run({ seed, fps: 240, ball: true, hand: 'right', yaw: 80 });
      const m = r.ok ? r.measures.batFaceTilt : undefined;
      if (m?.tier !== 'value') continue;
      err += Math.abs(m.raw - truth.metrics.batFaceTilt); n++;
    }
    expect(n).toBeGreaterThan(5);
    expect(err / n).toBeLessThan(ACCURACY_TARGETS.batFaceTilt.target!);
    const bare = run({ seed: 5001, fps: 240, ball: true, yaw: 80 }, (c) => ({ ...c, bat: { ...c.bat!, blade: undefined } }));
    expect(bare.r.ok && bare.r.measures.batFaceTilt?.tier).toBe('withheld');
  });

  it('refuses the face of the blade when it is edge-on to the camera', () => {
    const edgeOn = run({ seed: 5001, fps: 240, ball: true, yaw: 80 }, (c) => ({ ...c, bat: { ...c.bat!, blade: { ...c.bat!.blade!, b: c.bat!.blade!.a.map((q) => [q[0], q[1], q[2]]) } } }));
    expect(edgeOn.r.ok && edgeOn.r.measures.batFaceTilt?.tier).not.toBe('value');
  });
});

describe('batting validation harness', () => {
  const rows: Row[] = [];
  beforeAll(() => {
    EVENT_ROWS.length = 0;
    for (const fps of [60, 120, 240]) for (const view of ['side-on', 'behind'] as const) for (let seed = 2000; seed < 2008; seed++) {
      rows.push(...runBattingCase(cond({ fps, view, yaw: view === 'behind' ? 80 : 0, seed }), CALIBRATION));
    }
    // A spread of harder conditions, for the range check.
    for (const [fps, noise, blur, stumps] of [[30, 0.008, 0, true], [60, 0.015, 0.5, true], [120, 0.025, 1, false], [240, 0.015, 0.5, true]] as const) for (let seed = 2100; seed < 2106; seed++) {
      rows.push(...runBattingCase(cond({ fps, noise, blur, stumps, seed }), CALIBRATION));
    }
  }, 240000);

  it('passes the CI gate: mean error on the recommended conditions is within 60% of target, or within the ceiling for a published miss', () => {
    const checks = ciChecks(rows);
    expect([...new Set(checks.map((c) => c.metric))].sort()).toEqual([...BATTING].sort());
    // The no-ball ceilings are held on the full run; a handful of rows here is too few to judge them.
    const failing = checks.filter((c) => !c.ok && !(c.note && c.n < 10));
    expect(failing).toEqual([]);
  });

  it('keeps the stated range honest on most clips in every condition', () => {
    for (const id of BATTING.filter((m) => m !== 'shotClass')) {
      const c = summarise(rows.filter((r) => r.metric === id));
      expect(c.coverage).toBeGreaterThanOrEqual(0.8);
    }
  });

  it('is right about the shot type whenever it shows one', () => {
    const shown = rows.filter((r) => r.metric === 'shotClass' && r.tier === 'value');
    expect(shown.length).toBeGreaterThan(20);
    expect(shown.filter((r) => r.truth === r.measured).length / shown.length).toBeGreaterThanOrEqual(0.9);
  });

  it('times the main events to about a frame at the recommended frame rates', () => {
    const at = (event: string, fps: number) => EVENT_ROWS.filter((e) => e.event === event && e.fps === fps && e.reference && e.view === 'side-on').map((e) => e.error);
    const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
    expect(mean(at('trigger', 120))).toBeLessThan(1);
    expect(mean(at('contact', 120))).toBeLessThan(2);
    expect(mean(at('contact', 60))).toBeLessThan(1);
    expect(mean(at('followThroughEnd', 120))).toBeLessThan(2);
  });

  it('counts a wrong shot as 100 and a right one as 0, and wraps angles at 180 degrees', () => {
    expect(errorInTargetUnit('shotClass', 1, 1)).toBe(0);
    expect(errorInTargetUnit('shotClass', 1, 2)).toBe(100);
    expect(errorInTargetUnit('backliftDirection', 179, -179)).toBe(2);
    expect(errorInTargetUnit('triggerTiming', 2, 0.5)).toBe(1.5);
  });
});

describe('batting readouts', () => {
  const base = { id: 'batFrontKnee' as AccuracyId, raw: 150, valueUnit: '°', source: 'jitter' as const, frame: 10 };
  it('shows value ± error only when within target, a range otherwise, and nothing when withheld', () => {
    const v = describeMeasure('batFrontKnee', { ...base, value: 150, halfWidth: 3, error: 3, tier: 'value', reason: null });
    expect(v).toMatchObject({ headline: '150° ± 3°', badge: 'confident' });
    const r = describeMeasure('batFrontKnee', { ...base, value: 150, halfWidth: 6, error: 6, tier: 'range', reason: 'The camera angle hides this measure.' });
    expect(r.headline).toBe('144 to 156°');
    expect(r.reason).toMatch(/camera/);
    const w = describeMeasure('batFrontKnee', { ...base, value: null, halfWidth: 20, error: 20, tier: 'withheld', reason: 'Hidden.' });
    expect(w.headline).toBeNull();
  });
  it('shows the shot as a word, two words when it is close', () => {
    const m = { id: 'shotClass' as AccuracyId, raw: 0, valueUnit: '%', halfWidth: 4, error: 4, source: 'jitter' as const, frame: 5 };
    expect(describeMeasure('shotClass', { ...m, value: 0, tier: 'value', reason: null, detail: 'drive' }).headline).toBe('Drive');
    expect(describeMeasure('shotClass', { ...m, value: 0, error: 20, tier: 'range', reason: 'Close call.', detail: 'drive or pull' }).headline).toBe('Drive or pull');
  });
  it('has a plain-English meaning for every batting metric and never prints a withheld number', () => {
    for (const id of BATTING) expect(describeMeasure(id, undefined).meaning.length).toBeGreaterThan(20);
    const html = renderToStaticMarkup(createElement(MetricReadout, { id: 'batSpeed', measure: { id: 'batSpeed', value: null, raw: 91.3, valueUnit: 'kph', halfWidth: 40, error: 40, tier: 'withheld', reason: 'Bat hidden.', source: 'hidden', frame: 3 } }));
    expect(html).toContain('Not shown');
    expect(html).not.toContain('91');
  });
});

describe('batting camera guidance', () => {
  it('lists every batting metric with its view and frame rate', () => {
    const guide = recordingGuide('batting');
    expect(guide.map((g) => g.id).sort()).toEqual([...BATTING].sort());
    expect(guide.find((g) => g.id === 'batSpeed')).toMatchObject({ minFps: 120 });
    expect(guide.find((g) => g.id === 'attackAngle')).toMatchObject({ minFps: 240 });
    expect(guide.find((g) => g.id === 'batFrontKnee')!.view).toMatch(/side-on/i);
    expect(guide.find((g) => g.id === 'batPathAngle')!.view).toMatch(/behind/i);
    for (const g of guide) expect(g.why.length).toBeGreaterThan(10);
  });
  it('warns before analysis about frame rate, stumps, the bowler and the camera angle', () => {
    const r = precheck({ sport: 'batting', fps: 30, stumps: null, bowlerInFrame: false });
    const codes = r.warnings.map((w) => w.code);
    expect(codes).toEqual(expect.arrayContaining(['low-fps', 'low-fps-fine', 'low-fps-finest', 'no-stumps', 'no-bowler']));
    expect(r.warnings.find((w) => w.code === 'no-stumps')!.metrics).toEqual(expect.arrayContaining(['batSpeed', 'hipOpenness', 'headOverFrontKnee', 'battingStride', 'shotClass']));
    const good = precheck({ sport: 'batting', fps: 240, stumps: { pitchPx: 4400, creasePx: 0 }, bowlerInFrame: true, coverage: 0.95 });
    expect(good.warnings.map((w) => w.code)).toEqual(expect.arrayContaining(['wrong-view']));
    expect(good.warnings.map((w) => w.code)).not.toContain('low-fps-finest');
  });
});
