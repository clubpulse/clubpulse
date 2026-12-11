import { linearRegression, projectForward, summariseDevelopment, summariseProgress, trendWord, type AnalysisRow } from '@/lib/analysis/reports';

const row = (id: string, at: string, kind: 'ball' | 'pose', json: AnalysisRow['result_json'], note: string | null = null): AnalysisRow => ({
  id, created_at: at, analysis_type: kind, result_json: json, coaching_paragraph: note,
});

describe('development trajectory', () => {
  it('fits a straight line and projects five sessions ahead', () => {
    const reg = linearRegression([10, 20, 30, 40]);
    expect(reg.slope).toBeCloseTo(10);
    expect(reg.r2).toBeCloseTo(1);
    expect(projectForward(reg, 5, 4)).toBeCloseTo(90);
  });

  it('calls a flat run steady and a rising mark improving', () => {
    expect(trendWord(0.1, true)).toBe('Steady');
    expect(trendWord(2, true)).toBe('Improving');
    expect(trendWord(-2, true)).toBe('Slipping');
  });

  it('needs two sessions before it draws a trend, then projects the mark', () => {
    const one = summariseDevelopment([row('a', '2026-01-01T00:00:00Z', 'pose', { overall: 40 })]);
    expect(one.metrics).toEqual([]);
    expect(one.poseGap).toBe(1);

    const two = summariseDevelopment([
      row('b', '2026-02-01T00:00:00Z', 'pose', { overall: 60, metrics: [{ key: 'balance', label: 'Balanced base', score: 70 }] }),
      row('a', '2026-01-01T00:00:00Z', 'pose', { overall: 40, metrics: [{ key: 'balance', label: 'Balanced base', score: 50 }] }, 'Keep your head still.'),
    ]);
    const overall = two.metrics.find((m) => m.id === 'overall')!;
    expect(overall.current).toBe(60);
    expect(overall.projected).toBeGreaterThan(60);
    expect(overall.word).toBe('Improving');
    expect(two.poseNote).toBe('Keep your head still.');
    expect(two.timeline[0].summary).toBe('60/100');
    expect(two.poseGap).toBe(0);
  });

  it('lists newest sessions first and charts marks oldest first', () => {
    const report = summariseProgress([
      row('b', '2026-02-01T00:00:00Z', 'pose', { overall: 70 }),
      row('a', '2026-01-01T00:00:00Z', 'ball', { speed_kph: 110 }, 'A fuller follow-through.'),
    ]);
    expect(report.sessions.map((s) => s.id)).toEqual(['b', 'a']);
    expect(report.marks).toEqual([70]);
    expect(report.speeds).toEqual([110]);
    expect(report.sessions[1].note).toBe('A fuller follow-through.');
  });
});
