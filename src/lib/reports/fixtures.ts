// Synthetic fixtures for tests and sample PDFs. No real customer data.

import type { NetLabSession } from '@/lib/net-lab/model';
import type { ProgressClip } from './session-progress';
import type { SquadRow } from './builders';

const metric = (key: string, label: string, score: number, value = score, unit = '') => ({ key, label, value, score, unit });

export function fixtureClip(partial: Partial<ProgressClip> & { id: string; overall: number; createdAt: string }): ProgressClip {
  const mark = partial.overall;
  return {
    mode: 'batting',
    view: 'side',
    shotType: 'drive',
    metrics: [
      metric('headLevel', 'Eyes level at stance', Math.min(100, mark + 8), 4, 'deg'),
      metric('eyesOnBall', 'Eyes on the ball at contact', Math.max(40, mark - 4), 12, 'deg'),
      metric('headOverFront', 'Head over the front foot', Math.max(40, mark - 2), 0.18),
      metric('batSwingPlane', 'Bat angle from vertical', Math.min(100, mark + 4), 14, 'deg'),
      metric('shoulderLevel', 'Shoulder alignment', Math.max(40, mark - 8), 6, 'deg'),
      metric('balance', 'Balanced base', Math.max(40, mark - 6), 0.22),
      metric('headStability', 'Head stability', mark, Number((0.18 - mark / 1000).toFixed(2))),
    ],
    oneFix: 'Keep your head still through the shot.',
    ...partial,
  };
}

export const FIXTURE_CLIPS: ProgressClip[] = [
  fixtureClip({ id: 'c5', overall: 74, createdAt: '2026-12-20T10:00:00Z', sessionId: 's3' }),
  fixtureClip({ id: 'c4', overall: 70, createdAt: '2026-12-18T10:00:00Z', sessionId: 's3' }),
  fixtureClip({ id: 'c3', overall: 66, createdAt: '2026-12-16T10:00:00Z', sessionId: 's2' }),
  fixtureClip({ id: 'c2', overall: 61, createdAt: '2026-12-14T10:00:00Z', sessionId: 's2' }),
  fixtureClip({ id: 'c1', overall: 58, createdAt: '2026-12-12T10:00:00Z', sessionId: 's1' }),
];

export const FIXTURE_NET_LAB: NetLabSession = {
  id: '11111111-1111-4111-8111-111111111111',
  overs: '3',
  handedness: 'RHB',
  cameraEnd: 'bowler',
  startedAt: '2026-12-21T10:00:00Z',
  endsAt: '2026-12-21T10:40:00Z',
  full: false,
  fullReason: null,
  balls: [
    { id: 'b1', index: 1, label: '1.1', state: 'ready', clipUrl: null, ballSpeedKph: 112, shotSpeedKph: 84, line: 'off', length: 'good', lineLabel: 'Off', lengthLabel: 'Good', projectedRuns: 1, runs: 1, scoredRuns: 1, wicket: false, wagonDeg: 40, pitch: null, note: null, colour: '#C6FF1A' },
    { id: 'b2', index: 2, label: '1.2', state: 'ready', clipUrl: null, ballSpeedKph: 118, shotSpeedKph: null, line: 'middle', length: 'full', lineLabel: 'Middle', lengthLabel: 'Full', projectedRuns: 4, runs: 4, scoredRuns: 4, wicket: false, wagonDeg: 10, pitch: null, note: null, colour: '#C6FF1A' },
    { id: 'b3', index: 3, label: '1.3', state: 'manual', clipUrl: null, ballSpeedKph: null, shotSpeedKph: null, line: null, length: null, lineLabel: null, lengthLabel: null, projectedRuns: null, runs: 0, scoredRuns: 0, wicket: true, wagonDeg: null, pitch: null, note: null, colour: '#F87171' },
  ],
  score: { runs: 5, wickets: 1, balls: 3, overs: '0.3', runRate: '10.0' },
};

export const FIXTURE_SQUAD: SquadRow[] = [
  { name: 'Alex Player', junior: false, sessions: 4, mark: 72, trend: 'improving', oneFix: 'Keep your head still through the shot.', blocked: false, change: 6, marks: [66, 72] },
  { name: 'Junior Example', junior: true, sessions: 2, mark: 64, trend: null, oneFix: 'Watch the ball onto the bat.', blocked: false, change: 2, marks: [62, 64] },
];
