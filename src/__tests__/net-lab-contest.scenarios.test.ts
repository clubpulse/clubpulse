import { decide } from '@/lib/net-lab/contest/engine';
import { SCENARIOS } from '@/lib/net-lab/contest/scenarios';
import { parseBallStory } from '@/lib/net-lab/contest/ballstory';
import { OUTCOMES } from '@/lib/net-lab/contest/types';

describe('worked examples', () => {
  it.each(SCENARIOS.map((s) => [s.label, s] as const))('%s gives the expected call', (_n, s) => {
    const call = decide(s.input, s.field, s.format);
    expect(call.outcome).toBe(s.expect);
    expect(s.field.fielders.length).toBe(11);
  });
  it('cover every outcome', () => {
    const seen = new Set(SCENARIOS.map((s) => decide(s.input, s.field, s.format).outcome));
    for (const o of OUTCOMES) expect(seen.has(o)).toBe(true);
  });
  it('no-ball + 4 totals 5', () => {
    const s = SCENARIOS.find((x) => x.id === 'no-ball-4')!;
    expect(decide(s.input, s.field, s.format).totalRuns).toBe(5);
  });
});

describe('ball story hookup', () => {
  const good = {
    fps: 120,
    delivery: { paceMs: 36, bounce: { x: 0.1, y: -4 }, atBatter: { x: 0.2, z: 0.8 }, projected: { x: 0.6, z: 0.5 }, confidence: 0.9 },
    foot: { rearEdgeY: 8.9, confidence: 0.9, frame: 12 },
    shot: { offered: false, contact: 'none' },
  };
  it('accepts a ball story and the engine can call it', () => {
    const parsed = parseBallStory(good)!;
    expect(parsed.fps).toBe(120);
    expect(decide(parsed.input, SCENARIOS[0].field).outcome).toBe('dot');
  });
  it('keeps what it could not read as missing, never a guess', () => {
    const parsed = parseBallStory({ delivery: good.delivery })!;
    const call = decide(parsed.input, SCENARIOS[0].field);
    expect(call.outcome).toBeNull();
    expect(call.missing).toEqual(expect.arrayContaining(['the front foot', 'what the batter did']));
  });
  it('rejects out of range numbers and non-objects', () => {
    expect(parseBallStory(null)).toBeNull();
    expect(parseBallStory('x')).toBeNull();
    expect(parseBallStory({ ...good, delivery: { ...good.delivery, paceMs: 900 } })).toBeNull();
    expect(parseBallStory({ ...good, shot: { offered: true, contact: 'banana' } })).toBeNull();
  });
  it('drops unknown fields, so a clip path cannot ride along', () => {
    const parsed = parseBallStory({ ...good, clipUrl: 'https://x/y.mp4' })!;
    expect(JSON.stringify(parsed.input)).not.toContain('clipUrl');
  });
});
