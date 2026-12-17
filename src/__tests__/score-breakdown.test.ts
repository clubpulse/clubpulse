import { scoreBreakdown } from '@/lib/analysis/score-breakdown';
import { overallScore, type MetricResult } from '@/lib/analysis/pose-metrics';
import { FAR_ADVICE, RECOMMENDED_LABEL } from '@/lib/analysis/framing';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const m = (key: string, score: number, excused = false): MetricResult => ({
  key, label: key.toUpperCase(), score, value: score, unit: '°', ideal: [0, 1], tolerance: 1, tip: '', ...(excused ? { excused: true } : {}),
}) as MetricResult;

describe('score breakdown', () => {
  it('the counted checks average to the overall score', () => {
    const metrics = [m('a', 90), m('b', 80), m('c', 70), m('d', 100)];
    const b = scoreBreakdown(metrics);
    expect(b.counted.map((r) => r.score)).toEqual([90, 80, 70, 100]);
    expect(b.average).toBe(overallScore(metrics));
    expect(Math.round(b.counted.reduce((s, r) => s + r.score, 0) / b.counted.length)).toBe(b.average);
    expect(b.line).toBe('Average of 4 checks');
  });

  it('skipped checks are listed as excluded and never averaged', () => {
    const metrics = [m('a', 90), m('b', 80), m('c', 70), m('far', 0, true), m('bat', 0, true)];
    const b = scoreBreakdown(metrics);
    expect(b.counted.map((r) => r.key)).toEqual(['a', 'b', 'c']);
    expect(b.skipped.map((r) => r.key)).toEqual(['far', 'bat']);
    expect(b.average).toBe(80);
    expect(b.line).toBe('Average of 3 checks · 2 skipped, not counted');
  });

  it('uses the singular for one check', () => {
    expect(scoreBreakdown([m('a', 60)]).line).toBe('Average of 1 check');
  });
});

describe('recommended settings', () => {
  it('far advice sits under the Recommended settings label in the code and the guide', () => {
    expect(FAR_ADVICE).toBe('Recommended settings: 4K at 60 fps, keep the whole player in frame.');
    expect(FAR_ADVICE.startsWith(RECOMMENDED_LABEL)).toBe(true);
    const guide = readFileSync(join(process.cwd(), 'src/lib/analysis/film-guide.ts'), 'utf8');
    expect(guide).toContain("label: 'Recommended settings'");
    expect(guide).toContain("RECOMMENDED_LEAD = '4K at 60 fps, keep the whole player in frame.'");
  });
});
