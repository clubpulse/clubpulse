import { callFacts, drsCamera, drsSamples, drsTrack, FORMAT_KEYS, formatFor, footLabel, groundCamera, lengthZone, lineLabel, paceKmh, shotPoints, WIDE_BY_FORMAT } from '@/lib/net-lab/contest/view';
import { decide } from '@/lib/net-lab/contest/engine';
import { SCENARIOS } from '@/lib/net-lab/contest/scenarios';

describe('format choices', () => {
  it('wides get stricter from Test to T20', () => {
    expect(WIDE_BY_FORMAT.t20.wideOffM).toBeLessThan(WIDE_BY_FORMAT['one-day'].wideOffM);
    expect(WIDE_BY_FORMAT['one-day'].wideOffM).toBeLessThan(WIDE_BY_FORMAT.test.wideOffM);
    expect(FORMAT_KEYS.every((k) => formatFor(k).wideLegM! > 0)).toBe(true);
  });
});

describe('stat words', () => {
  it('pace, line, length and the foot', () => {
    expect(paceKmh(36)).toBe(130); expect(paceKmh(null)).toBeNull();
    expect(lineLabel(0.05)).toBe('Stumps'); expect(lineLabel(0.25)).toBe('Off stump'); expect(lineLabel(-0.6)).toBe('Outside leg'); expect(lineLabel(1.4)).toBe('Wide of off'); expect(lineLabel(null)).toBeNull();
    expect(lengthZone(-10.06 + 1)).toBe('Yorker'); expect(lengthZone(-10.06 + 3)).toBe('Full'); expect(lengthZone(-10.06 + 6)).toBe('Good'); expect(lengthZone(-10.06 + 9)).toBe('Short');
    expect(footLabel(-0.03)).toBe('3 cm over'); expect(footLabel(0.02)).toBe('2 cm behind'); expect(footLabel(null)).toBeNull();
  });
  it('reads them off a real call and shows nothing when the tracker did not read it', () => {
    const s = SCENARIOS.find((x) => x.id === 'dot-left')!;
    const c = decide(s.input, s.field);
    expect(callFacts(c).pace).toBe(130);
    expect(callFacts({ evidence: { footMarginM: null, landingFrame: null, bounce: null } })).toEqual({ pace: null, line: null, length: null });
  });
});

describe('cameras', () => {
  it('a further shot is higher on the screen, and height lifts the ball', () => {
    const p = groundCamera(320);
    expect(p(0, 40)[1]).toBeLessThan(p(0, 10)[1]);
    expect(p(0, 10, 5)[1]).toBeLessThan(p(0, 10, 0)[1]);
    expect(p(30, 0)[0]).toBeGreaterThan(p(-30, 0)[0]);
  });
  it('the DRS view puts the batter end higher up the screen than the bowler end', () => {
    const d = drsCamera();
    expect(d(0, 0, 20)[1]).toBeLessThan(d(0, 0, 0)[1]);
  });
  it('thins a flight and stops it where the call says', () => {
    const s = SCENARIOS.find((x) => x.expect === '4')!;
    const c = decide(s.input, s.field);
    const pts = shotPoints(c, 20);
    expect(pts.length).toBeGreaterThan(2); expect(pts.length).toBeLessThanOrEqual(22);
  });
});

describe('the DRS track', () => {
  it('draws bowled, lbw and wide from what was read, and nothing for a run', () => {
    for (const [expect_, mode] of [['bowled', 'bowled'], ['lbw', 'lbw'], ['wide', 'wide']] as const) {
      const s = SCENARIOS.find((x) => x.expect === expect_)!;
      const c = decide(s.input, s.field, s.format);
      const t = drsTrack(c as never);
      expect(t?.mode).toBe(mode);
      const smp = drsSamples(t!);
      expect(smp.pre[0].h).toBeGreaterThan(smp.pre[smp.pre.length - 1].h);
    }
    const run = SCENARIOS.find((x) => x.expect === '4')!;
    expect(drsTrack(decide(run.input, run.field) as never)).toBeNull();
  });
});
