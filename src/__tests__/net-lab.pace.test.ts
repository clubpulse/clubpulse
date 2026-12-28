// Pace: the tracker contract (v2), storage compatibility, confidence rules and wording. No range is ever made up.
import fs from 'fs';
import path from 'path';
import golden from './fixtures/net-lab-pace-contract.json';
import {
  PACE_DEPENDS_ON, PACE_LABEL_FIRST_DETECTION, PACE_LABEL_RELEASE, PACE_LABEL_UNSPECIFIED, PACE_NOT_VALIDATED,
  paceStorageOn, paceView, parsePace,
} from '@/lib/net-lab/pace';
import { parseTrackerBody } from '@/lib/net-lab/tracker';
import { toBall, type BallRow } from '@/lib/net-lab/model';
import { ballColumns, readingPatch } from '@/lib/net-lab/service';

jest.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => ({}) }));
jest.mock('@/lib/account/lock', () => ({ accountLockFor: async () => null, LOCK_MESSAGES: {}, LOCKED_ACTION_ERROR: '', underEighteenLockEnabled: () => false }));
jest.mock('@/lib/net-lab/replay/pose-job', () => ({ startPoseJob: jest.fn() }));

const release = { ...golden };
const base = { state: 'ready', ballSpeedKph: 121, shotSpeedKph: null, line: 'off', length: 'good', projectedRuns: null, wagonDeg: null, note: null };
const row = (over: Partial<BallRow> = {}): BallRow => ({
  id: 'b1', ball_index: 0, analysis_state: 'ready', ball_speed_kph: 121, shot_speed_kph: null, line: 'off', length: 'good', projected_runs: null,
  runs: null, is_wicket: false, wagon_deg: null, tracker_note: null, uploaded_at: '2026-12-28T10:00:00Z', ...over,
});

describe('tracker contract v2', () => {
  it('parses the exact object the Python service writes (golden fixture shared with the Python tests)', () => {
    expect(parsePace(golden)).toEqual({
      kind: 'release', lowKph: 118, highKph: 124, midKph: 121, confidence: 'medium', reference: 'assumed_release_point',
      calibration: { points: 6, rmsM: 0.0312, cameraEnd: 'behind_bowler' }, validation: 'not_validated', methodVersion: 'net_lab_pace.v1',
    });
  });
  it('carries it through a full tracker reply', () => {
    const r = parseTrackerBody({ ...base, pace: release });
    expect(r?.pace?.lowKph).toBe(118);
    expect(r?.pace?.highKph).toBe(124);
    expect(r?.ballSpeedKph).toBe(121);
  });
  it('an older reply with no pace object still parses, with no range', () => {
    const r = parseTrackerBody(base);
    expect(r).not.toBeNull();
    expect(r?.pace).toBeNull();
    expect(r?.ballSpeedKph).toBe(121);
  });
  it('rejects an incoherent range instead of repairing it', () => {
    for (const bad of [
      { ...release, lowKph: 130 }, { ...release, highKph: 300 }, { ...release, lowKph: -1 }, { ...release, kind: 'average' },
      { ...release, confidence: 'certain' }, { ...release, lowKph: '118' }, null, 'x', [], {},
    ]) expect(parsePace(bad)).toBeNull();
    expect(parseTrackerBody({ ...base, pace: { ...release, lowKph: 130 } })?.pace).toBeNull();
  });
  it('drops unknown fields and ignores a central estimate outside the range', () => {
    const p = parsePace({ ...release, midKph: 200, extra: 'x' });
    expect(p?.midKph).toBeNull();
    expect(p).not.toHaveProperty('extra');
  });
});

describe('confidence', () => {
  it('high is capped at medium unless the reading says it was validated against radar', () => {
    expect(parsePace({ ...release, confidence: 'high' })?.confidence).toBe('medium');
    expect(parsePace({ ...release, confidence: 'high', validation: 'not_validated' })?.confidence).toBe('medium');
    expect(parsePace({ ...release, confidence: 'high', validation: 'something else' })?.confidence).toBe('medium');
    expect(parsePace({ ...release, confidence: 'high', validation: 'radar_validated' })?.confidence).toBe('high');
  });
  it('low and medium are kept as given', () => {
    expect(parsePace({ ...release, confidence: 'low' })?.confidence).toBe('low');
    expect(parsePace({ ...release, confidence: 'medium' })?.confidence).toBe('medium');
  });
});

describe('storage compatibility', () => {
  const ON = { NET_LAB_PACE_STORED: 'true' };
  it('is off unless explicitly turned on', () => {
    expect(paceStorageOn({})).toBe(false);
    expect(paceStorageOn({ NET_LAB_PACE_STORED: '1' })).toBe(false);
    expect(paceStorageOn(ON)).toBe(true);
  });
  it('does not touch the new column while the flag is off', () => {
    const old = process.env.NET_LAB_PACE_STORED;
    delete process.env.NET_LAB_PACE_STORED;
    try {
      expect(ballColumns()).not.toContain('ball_pace');
      const patch = readingPatch({ ...(parseTrackerBody({ ...base, pace: release })!) });
      expect(patch).not.toHaveProperty('ball_pace');
      expect(patch.ball_speed_kph).toBe(121);
    } finally { if (old !== undefined) process.env.NET_LAB_PACE_STORED = old; }
  });
  it('reads and writes it when the flag is on, and writes nothing when the tracker gave no range', () => {
    process.env.NET_LAB_PACE_STORED = 'true';
    try {
      expect(ballColumns()).toContain('ball_pace');
      expect(readingPatch(parseTrackerBody({ ...base, pace: release })!)).toHaveProperty('ball_pace');
      expect(readingPatch(parseTrackerBody(base)!)).not.toHaveProperty('ball_pace');
    } finally { delete process.env.NET_LAB_PACE_STORED; }
  });
  it('a historical row (single number, no column) becomes a ball with no range', () => {
    const ball = toBall(row(), 'RHB', null)!;
    expect(ball.pace).toBeNull();
    expect(ball.ballSpeedKph).toBe(121);
  });
  it('a stored range is re-validated on the way out, never trusted', () => {
    expect(toBall(row({ ball_pace: golden }), 'RHB', null)!.pace?.highKph).toBe(124);
    expect(toBall(row({ ball_pace: { ...golden, lowKph: 999 } }), 'RHB', null)!.pace).toBeNull();
    expect(toBall(row({ ball_pace: 'garbage' }), 'RHB', null)!.pace).toBeNull();
    expect(toBall(row({ ball_pace: { ...golden, confidence: 'high' } }), 'RHB', null)!.pace?.confidence).toBe('medium');
  });
});

describe('presentation', () => {
  it('a release estimate shows its genuine range, confidence and the two caveats', () => {
    const v = paceView(parsePace(golden), 121)!;
    expect(v.label).toBe(PACE_LABEL_RELEASE);
    expect(v.label).toBe('Estimated release pace');
    expect(v.value).toBe('118 to 124 km/h');
    expect(v.isRange).toBe(true);
    expect(v.confidence).toBe('Medium confidence');
    expect(v.notes).toEqual(expect.arrayContaining([PACE_DEPENDS_ON, PACE_NOT_VALIDATED]));
    expect(PACE_NOT_VALIDATED).toBe('Not validated against radar measurements.');
  });
  it('a first-detection estimate is labelled that way and never as release pace', () => {
    const v = paceView(parsePace({ ...golden, kind: 'first_detection' }), null)!;
    expect(v.label).toBe(PACE_LABEL_FIRST_DETECTION);
    expect(v.label).toBe('Estimated pace at first detection');
  });
  it('low confidence is qualified, not hidden and not upgraded', () => {
    const v = paceView(parsePace({ ...golden, confidence: 'low' }), 121)!;
    expect(v.confidence).toBe('Low confidence');
    expect(v.notes[0]).toMatch(/rough guide/);
  });
  it('a historical single number keeps its value, gets no range and no release label', () => {
    const v = paceView(null, 121)!;
    expect(v.label).toBe(PACE_LABEL_UNSPECIFIED);
    expect(v.value).toBe('121 km/h');
    expect(v.isRange).toBe(false);
    expect(v.confidence).toBeNull();
    expect(v.value).not.toMatch(/ to /);
    expect(v.notes.join(' ')).toMatch(/not recorded/);
  });
  it('nothing recorded shows nothing', () => {
    expect(paceView(null, null)).toBeNull();
    expect(paceView(undefined, Number.NaN)).toBeNull();
    expect(paceView(null, 300)).toBeNull();
  });
  it('the screen uses the view and no longer says release speed', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'components/analyse/NetLabClient.tsx'), 'utf8');
    expect(src).toContain('paceView(');
    expect(src).not.toContain('Release speed');
  });
});

describe('no algorithm change', () => {
  it('the web adds no estimation: pace.ts has no arithmetic on speeds beyond rounding for display', () => {
    const src = fs.readFileSync(path.join(__dirname, '..', 'lib/net-lab/pace.ts'), 'utf8');
    expect(src).not.toMatch(/drag|release_y|homography|\* 3\.6|\/ 3\.6/);
  });
});
