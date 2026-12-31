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

export const FIXTURE_WELLNESS_TODAY = '2026-12-31';

function wellnessDay(date: string, sleep: number, mood: number, soreness: number, stress: number) {
  return { date, sleep, mood, soreness, stress };
}

/** 12 check-ins across 4 weeks. Sleep dips in the busiest training week. */
export const FIXTURE_WELLNESS_ENOUGH = {
  playerName: 'Alex Player',
  today: FIXTURE_WELLNESS_TODAY,
  junior: false,
  reader: 'player' as const,
  checkIns: [
    wellnessDay('2026-12-04', 4, 4, 4, 4),
    wellnessDay('2026-12-06', 4, 4, 3, 4),
    wellnessDay('2026-12-08', 4, 5, 4, 4),
    wellnessDay('2026-12-11', 4, 4, 4, 3),
    wellnessDay('2026-12-13', 3, 4, 3, 4),
    wellnessDay('2026-12-15', 4, 4, 4, 4),
    wellnessDay('2026-12-18', 2, 4, 3, 3),
    wellnessDay('2026-12-20', 2, 3, 2, 3),
    wellnessDay('2026-12-22', 3, 4, 3, 4),
    wellnessDay('2026-12-25', 4, 4, 4, 4),
    wellnessDay('2026-12-27', 4, 4, 4, 4),
    wellnessDay('2026-12-30', 4, 5, 4, 4),
  ],
  previousCheckIns: [
    wellnessDay('2026-11-10', 4, 4, 4, 4),
    wellnessDay('2026-11-14', 4, 4, 4, 3),
    wellnessDay('2026-11-18', 3, 4, 3, 4),
    wellnessDay('2026-11-22', 4, 4, 4, 4),
    wellnessDay('2026-11-26', 4, 3, 4, 4),
    wellnessDay('2026-11-30', 4, 4, 4, 4),
  ],
  recovery: [{ date: '2026-12-20', soreness: 2 }, { date: '2026-12-27', soreness: 4 }],
  previousRecovery: [{ date: '2026-11-22', soreness: 4 }],
  routineTicks: 9,
  previousRoutineTicks: 6,
  trainingDays: ['2026-12-18', '2026-12-20', '2026-12-22', '2026-12-06'],
  previousTrainingDays: ['2026-11-18', '2026-11-26'],
};

export const FIXTURE_WELLNESS_SHORT = {
  ...FIXTURE_WELLNESS_ENOUGH,
  checkIns: FIXTURE_WELLNESS_ENOUGH.checkIns.slice(0, 4),
  previousCheckIns: [],
  recovery: [],
  previousRecovery: [],
  routineTicks: 1,
  previousRoutineTicks: 0,
  trainingDays: ['2026-12-20'],
  previousTrainingDays: [],
};

export const FIXTURE_WELLNESS_JUNIOR = {
  ...FIXTURE_WELLNESS_ENOUGH,
  playerName: 'Sam',
  junior: true,
  reader: 'guardian' as const,
  checkIns: FIXTURE_WELLNESS_ENOUGH.checkIns.map((r, i) => (i >= 8 ? { ...r, mood: 2, stress: 2 } : r)),
};

export const FIXTURE_SQUAD: SquadRow[] = [
  { name: 'Alex Player', junior: false, sessions: 4, mark: 72, trend: 'improving', oneFix: 'Keep your head still through the shot.', blocked: false, change: 6, marks: [66, 72] },
  { name: 'Junior Example', junior: true, sessions: 2, mark: 64, trend: null, oneFix: 'Watch the ball onto the bat.', blocked: false, change: 2, marks: [62, 64] },
];
