import fs from 'fs';
import path from 'path';
import { ballDetailOf, defaultBall, metricsOf, pickHighlights, replaySourceOf, type BallDetail } from '@/lib/analysis/session-detail';

const read = (p: string) => fs.readFileSync(path.join(process.cwd(), p), 'utf8');
const row = (id: string, overall: number | null, json: Record<string, unknown> = {}) => ({
  id, created_at: '2026-01-01T10:00:00Z', analysis_type: 'pose', result_json: { overall, mode: 'batting', ...json }, coaching_paragraph: null,
});
const balls = (marks: Array<number | null>): BallDetail[] => marks.map((m, i) => ballDetailOf(row(`b${i + 1}`, m), i + 1));
const ids = (l: BallDetail[]) => l.map((d) => d.n);

describe('Top and Bottom balls', () => {
  it('skips highlights for one ball', () => {
    expect(pickHighlights(balls([70]))).toEqual({ top: [], bottom: [] });
  });
  it('splits 4 balls cleanly, no overlap', () => {
    const h = pickHighlights(balls([40, 90, 60, 75]));
    expect(ids(h.top)).toEqual([2, 4]);
    expect(ids(h.bottom)).toEqual([1, 3]);
  });
  it('gives the middle ball of an odd small session to the top only', () => {
    const h = pickHighlights(balls([50, 60, 70]));
    expect(ids(h.top)).toEqual([3, 2]);
    expect(ids(h.bottom)).toEqual([1]);
  });
  it('shows Top 5 and Bottom 5 for 12 balls, never the same ball twice', () => {
    const h = pickHighlights(balls([10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 15, 85]));
    expect(h.top).toHaveLength(5);
    expect(h.bottom).toHaveLength(5);
    expect(ids(h.top)).toEqual([10, 9, 12, 8, 7]);
    expect(ids(h.bottom)).toEqual([1, 11, 2, 3, 4]);
    expect(ids(h.top).filter((n) => ids(h.bottom).includes(n))).toEqual([]);
  });
  it('ignores unmarked balls', () => {
    expect(pickHighlights(balls([null, 80, null]))).toEqual({ top: [], bottom: [] });
  });
  it('opens the best ball first, else the first', () => {
    expect(defaultBall(balls([40, 90, 60]))).toBe(1);
    expect(defaultBall(balls([null, null]))).toBe(0);
  });
});

describe('biomechanics extraction', () => {
  it('keeps label, value, unit, score and excused, and drops junk', () => {
    const m = metricsOf({ metrics: [{ key: 'a', label: 'Front elbow', value: 112.46, unit: 'deg', score: 71.6 }, { label: 'Head', score: 40, excused: true }, { score: 1 }, null] });
    expect(m).toEqual([
      { key: 'a', label: 'Front elbow', value: 112.46, unit: 'deg', score: 72, excused: false },
      { key: 'm1', label: 'Head', value: null, unit: null, score: 40, excused: true },
    ]);
    expect(metricsOf(null)).toEqual([]);
  });
  it('builds a ball detail with strongest, weakest, speed, line and length', () => {
    const d = ballDetailOf(row('x', 66, { shotType: 'Cover drive', speed_kph: 118.4, line: 'Off stump', length: 'Good', metrics: [{ label: 'A', score: 90 }, { label: 'B', score: 30 }, { label: 'C', score: 99, excused: true }] }), 3);
    expect(d).toMatchObject({ n: 3, mark: 66, shot: 'Cover drive', weakest: 'B', strongest: 'A', speedKph: 118, line: 'Off stump', length: 'Good' });
    expect(d.metrics).toHaveLength(3);
  });
});

describe('replay source and fallback', () => {
  it('finds an https clip link or a safe storage path only', () => {
    expect(replaySourceOf({ clip_url: 'https://x.test/a.mp4' })).toEqual({ clipUrl: 'https://x.test/a.mp4', clipPath: null });
    expect(replaySourceOf({ clip_path: 'u/s/1.mp4' })).toEqual({ clipUrl: null, clipPath: 'u/s/1.mp4' });
    expect(replaySourceOf({ clip_url: 'javascript:alert(1)', clip_path: '../../etc' })).toEqual({ clipUrl: null, clipPath: null });
    expect(replaySourceOf(null)).toEqual({ clipUrl: null, clipPath: null });
  });
  it('has no clip for a row without one, and the view shows a muted notice instead of a player', () => {
    expect(ballDetailOf(row('n', 50), 1)).toMatchObject({ clipUrl: null, clipPath: null });
    const view = read('src/components/sessions/SessionReportView.tsx');
    expect(view).toContain('No replay saved for this ball');
    expect(view).toMatch(/detail\.clipUrl \? \(\s*<video[^>]*controls playsInline/);
  });
  it('keeps the existing report blocks and wires the highlights', () => {
    const view = read('src/components/sessions/SessionReportView.tsx');
    for (const t of ['Session mark', 'What worked', 'Main focus', 'Next session drill', 'Start another session', 'Highlights']) expect(view).toContain(t);
    expect(view).toContain('choose(d.n - 1, true)');
  });
});
