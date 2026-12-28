// SYNTHETIC FIXTURES for the development-only preview. Nothing here is real player, clip or club data.
// Every value is invented for visual inspection. Not imported by any production route.
import { buildAudience, type Audience } from '@/lib/nav/menu';
import { sideOnStance, closedShoulderFrontOnDrive, W, H } from '@/__tests__/fixtures/view-poses';
import { METRICS_BY_VIEW, scoreFor, type Landmark, type MetricResult } from '@/lib/analysis/pose-metrics';
import { flatWorld, type ReplayData } from '@/lib/replay/clip';
import type { Comparison, Trend } from '@/lib/analysis/compare';
import type { NetLabBall } from '@/lib/net-lab/model';

export const AUDIENCES: Record<string, { label: string; audience: Audience }> = {
  'adult-player': { label: 'Adult player', audience: buildAudience({ userRoles: ['player'], memberRoles: ['player'], junior: false, admin: false }) },
  'junior-player': { label: 'Junior player (original rules)', audience: buildAudience({ userRoles: ['player'], memberRoles: ['player'], junior: true, admin: false }) },
  coach: { label: 'Coach', audience: buildAudience({ userRoles: ['coach'], memberRoles: ['coach'], junior: false, admin: false }) },
  parent: { label: 'Parent', audience: buildAudience({ userRoles: ['parent'], memberRoles: ['parent'], junior: false, admin: false }) },
  admin: { label: 'Club admin', audience: buildAudience({ userRoles: ['club_admin'], memberRoles: ['club_admin'], junior: false, admin: true }) },
};

export const SYNTHETIC_USER = { id: '00000000-0000-4000-8000-000000000000', name: 'Sample Player' };

export const SIZE: [number, number] = [W, H];
export const sidePose: Landmark[] = sideOnStance()[0];
export const driveFrames: Landmark[][] = closedShoulderFrontOnDrive();

/** Real metric definitions with invented readings, so the figure shows real labels and colours. */
export const batMetrics: MetricResult[] = METRICS_BY_VIEW.side.batting.map((def, i) => {
  const [lo, hi] = def.ideal;
  const value = i % 3 === 0 ? lo - def.tolerance * 0.6 : (lo + hi) / 2;
  return { ...def, value, score: scoreFor(value, def.ideal, def.tolerance, def.best) };
});

export const replayData: ReplayData = (() => {
  const keypoints = driveFrames.map((f) => f.map((p) => [p.x, p.y, 0]));
  return { world: flatWorld(keypoints, SIZE, 0.9), hand: 'right', span: [0, 1.6], at: '2026-01-01T00:00:00Z' };
})();

export const comparison: Comparison = {
  when: '2026-12-14T10:00:00Z', overallNow: 74, overallBefore: 66, overall: 'better' as Comparison['overall'],
  headline: 'Synthetic example: up eight marks since the last clip.',
  better: [], worse: [], same: [],
};
export const trend: Trend = { marks: [58, 62, 66, 74], direction: 'up' as Trend['direction'], text: 'Synthetic example trend over four clips.', measures: [] };

const dots: Array<[number, number, string, string, number | null, boolean]> = [
  [0.45, 0.32, 'off', 'good', 8, false], [0.52, 0.2, 'middle', 'full', 0, false], [0.6, 0.45, 'leg', 'short', -22, false],
  [0.4, 0.28, 'off', 'good', 31, false], [0.5, 0.12, 'middle', 'yorker', null, true], [0.47, 0.36, 'off', 'good', 55, false],
];
export const balls: NetLabBall[] = dots.map(([x, y, line, length, deg, wicket], i) => ({
  id: `synthetic-${i}`, index: i, label: `Ball ${i + 1}`, state: 'ready', clipUrl: null, ballSpeedKph: null, shotSpeedKph: null,
  line: line as NetLabBall['line'], length: length as NetLabBall['length'], lineLabel: null, lengthLabel: null,
  projectedRuns: null, runs: null, scoredRuns: 0, wicket, wagonDeg: deg, pitch: { x, y }, note: null, colour: i % 2 ? '#C6FF1A' : '#FBBF24',
}));
export const trajectory = Array.from({ length: 28 }, (_, i) => ({ x: 120 + i * 10, y: 60 + Math.sin(i / 5) * 18 + i * 6 }));
export const fixtures = [
  { id: 'f1', opponent: 'Sample CC', match_date: '2026-05-02', start_time: '13:00:00', my_status: 'available' },
  { id: 'f2', opponent: 'Example Village', match_date: '2026-05-09', start_time: '11:30:00', my_status: null },
];
