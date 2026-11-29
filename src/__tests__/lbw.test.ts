import { predictLbw } from '@/lib/lbw/predict';
import { ADVISORY, type BallTrack, type LbwResult, type Prediction } from '@/lib/lbw/types';
import { LBW_CALIBRATION } from '@/lib/lbw/calibration.generated';
import { addToProfile, emptyProfile, profileCount } from '@/lib/lbw/profile';
import { makeDelivery, makeMatch, makePitch, type LbwDelivery } from './helpers/lbw-synth';

jest.setTimeout(60000);

const run = (d: LbwDelivery, ctx = {}) => predictLbw({ track: d.clip.track, impactZ: d.clip.impactZ, legSide: d.clip.legSide }, { pitch: d.truth.pitch, ...ctx });
const ok = (r: LbwResult): Prediction => { if (!r.ok) throw new Error(`refused: ${r.reason}`); return r; };

// A clean delivery with no dropouts, so a refusal in a test is the one the test makes.
const clean = (seed: number, o: Parameters<typeof makeDelivery>[2] = {}) => makeDelivery(makePitch(seed), seed + 1, { dropouts: false, ...o });

describe('synthetic generator', () => {
  it('is deterministic for a seed', () => {
    expect(makeMatch(5001, 5).deliveries.map((d) => d.truth.xs)).toEqual(makeMatch(5001, 5).deliveries.map((d) => d.truth.xs));
  });

  it('covers every surface, both bowler classes and short and long gaps', () => {
    const ds = Array.from({ length: 40 }, (_, i) => makeMatch(5000 + i, 10).deliveries).flat();
    expect(new Set(ds.map((d) => d.truth.pitch.surface))).toEqual(new Set(['turf', 'matting', 'artificial']));
    expect(new Set(ds.map((d) => d.truth.bowlerClass))).toEqual(new Set(['pace', 'spin']));
    expect(Math.min(...ds.map((d) => d.truth.toPad))).toBeLessThan(1.5);
    expect(Math.max(...ds.map((d) => d.truth.toPad))).toBeGreaterThan(4);
  });
});

describe('advisory output', () => {
  it('labels every result advisory only, prediction or refusal', () => {
    const results = makeMatch(5002, 12).deliveries.map((d) => run(d));
    expect(results.some((r) => r.ok)).toBe(true);
    for (const r of results) {
      expect(r.advisory).toBe(ADVISORY);
      if (r.ok) expect(r.summary.startsWith(ADVISORY)).toBe(true);
      else expect(r.message).toMatch(/Advisory only\.$/);
    }
  });

  it('gives a verdict, a probability and a range', () => {
    const p = ok(run(clean(5010, { bucket: 'long' })));
    expect(['hitting', 'missing', 'inconclusive']).toContain(p.verdict);
    expect(p.probability).toBeGreaterThanOrEqual(0);
    expect(p.probability).toBeLessThanOrEqual(1);
    expect(p.range.x[0]).toBeLessThan(p.range.x[1]);
    expect(p.range.y[0]).toBeLessThan(p.range.y[1]);
  });

  it('ships a calibration marked synthetic', () => {
    expect(LBW_CALIBRATION.source).toBe('synthetic');
    expect(LBW_CALIBRATION.priors.length).toBeGreaterThan(0);
  });
});

describe('refusals', () => {
  it('refuses when the bounce-to-pad distance is too small', () => {
    const d = clean(5020, { bucket: 'short' });
    const r = predictLbw({ track: d.clip.track, impactZ: d.truth.bounce.z + 0.2, legSide: 1 }, { pitch: d.truth.pitch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('bounce-to-pad-too-short');
  });

  it('refuses when there are too few frames', () => {
    const d = clean(5021);
    const t = d.clip.track;
    const short: BallTrack = { ...t, points: t.points.slice(0, 3) };
    const r = predictLbw({ track: short, impactZ: d.clip.impactZ }, { pitch: d.truth.pitch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(['dropout', 'too-few-frames-before', 'no-bounce', 'too-few-frames-after']).toContain(r.reason);
  });

  it('refuses when the track drops out', () => {
    const d = clean(5022, { bucket: 'long' });
    const pts = d.clip.track.points.map((p, i, a) => (i >= Math.floor(a.length / 3) && i < Math.floor(a.length / 3) + 6 ? null : p));
    const r = predictLbw({ track: { ...d.clip.track, points: pts }, impactZ: d.clip.impactZ }, { pitch: d.truth.pitch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('dropout');
  });

  it('refuses an empty track without throwing', () => {
    const r = predictLbw({ track: { t: [], points: [] }, impactZ: 18 }, {});
    expect(r.ok).toBe(false);
    expect(r.advisory).toBe(ADVISORY);
  });

  it('says why in words', () => {
    const d = clean(5020, { bucket: 'short' });
    const r = predictLbw({ track: d.clip.track, impactZ: d.truth.bounce.z + 0.2 }, {});
    if (!r.ok) expect(r.message).toMatch(/No call is made/);
  });
});

describe('uncertainty', () => {
  it('is wider for short bounce-to-pad gaps than long ones', () => {
    const width = (bucket: 'short' | 'long') => {
      const w: number[] = [];
      for (let s = 0; s < 25; s++) {
        const r = run(clean(5100 + s, { bucket, bowlerClass: 'pace' }));
        if (r.ok) w.push(r.sigma.x);
      }
      expect(w.length).toBeGreaterThan(8);
      return w.reduce((a, b) => a + b, 0) / w.length;
    };
    expect(width('short')).toBeGreaterThan(width('long'));
  });

  it('is wider with fewer frames after the bounce', () => {
    const d = clean(5030, { bucket: 'long', fps: 240 });
    const full = ok(run(d));
    const t = d.clip.track;
    const cut = Math.floor(full.bounce.t / (t.t[1] - t.t[0])) + 4;
    const fewer = run(d, {}) && predictLbw({ track: { ...t, t: t.t.slice(0, cut), points: t.points.slice(0, cut) }, impactZ: d.clip.impactZ }, { pitch: d.truth.pitch });
    if (fewer.ok) expect(fewer.sigma.x).toBeGreaterThan(full.sigma.x);
    else expect(fewer.reason).toBeDefined();
  });
});

describe('priors and profile', () => {
  it('uses the pitch-type prior before a match profile exists, and the match profile once it has enough', () => {
    const m = makeMatch(5040, 14, { dropouts: false });
    let state = emptyProfile();
    let sawPitchType = false;
    let sawMatch = false;
    for (const d of m.deliveries) {
      const r = run(d, { profile: state });
      if (r.ok) {
        if (profileCount(state, r.observation.bowlerClass) === 0) { expect(r.priorSource).not.toBe('match'); sawPitchType ||= r.priorSource === 'pitch-type' || r.priorSource === 'global'; }
        sawMatch ||= r.priorSource === 'match';
        state = addToProfile(state, r.observation);
      }
    }
    expect(sawPitchType).toBe(true);
    expect(sawMatch).toBe(true);
  });

  it('does not learn from a delivery with too little track', () => {
    const d = clean(5050, { bucket: 'long' });
    const p = ok(run(d));
    const next = addToProfile(emptyProfile(), { ...p.observation, postFrames: 1 });
    expect(next.observations.length).toBe(0);
  });

  it('priorMode none ignores priors', () => {
    const d = clean(5060);
    expect(ok(run(d, { priorMode: 'none' })).priorSource).toBe('none');
  });
});

describe('held-out accuracy (synthetic, seeds 5000+)', () => {
  // Small sample and generous limits: the full numbers are in docs/lbw-advisory.md.
  const rows: { p: Prediction; d: LbwDelivery }[] = [];
  let refused = 0;
  let total = 0;
  beforeAll(() => {
    for (let s = 5200; s < 5212; s++) {
      let state = emptyProfile();
      const m = makeMatch(s, 15);
      for (const d of m.deliveries) {
        total++;
        const r = run(d, { profile: state });
        if (r.ok) { rows.push({ p: r, d }); state = addToProfile(state, r.observation); } else refused++;
      }
    }
  });

  it('predicts most deliveries and refuses a minority', () => {
    expect(refused / total).toBeLessThan(0.35);
    expect(rows.length).toBeGreaterThan(100);
  });

  it('lands within a few centimetres at the stumps on average', () => {
    const err = rows.reduce((a, { p, d }) => a + Math.abs(p.predicted.x - d.truth.xs), 0) / rows.length;
    expect(err).toBeLessThan(0.05);
  });

  it('is mostly right when it makes a decisive call', () => {
    const decisive = rows.filter(({ p }) => p.verdict !== 'inconclusive');
    expect(decisive.length).toBeGreaterThan(40);
    const right = decisive.filter(({ p, d }) => (p.verdict === 'hitting') === d.truth.hit).length;
    expect(right / decisive.length).toBeGreaterThan(0.9);
  });

  it('holds the stated range most of the time', () => {
    const inside = rows.filter(({ p, d }) => d.truth.xs >= p.range.x[0] && d.truth.xs <= p.range.x[1]).length;
    expect(inside / rows.length).toBeGreaterThan(0.8);
  });
});
