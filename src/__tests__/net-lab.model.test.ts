import {
  ballLabel, clipType, outcomeColour, oversText, pitchPoint, runRate, scorecard, scoredRuns, sessionClosed, toBall, toSession, wagonEnd,
  type BallRow, type SessionRow,
} from '@/lib/net-lab/model';

const ball = (over: Partial<BallRow> = {}): BallRow => ({
  id: 'ball-1',
  ball_index: 0,
  analysis_state: 'manual',
  ball_speed_kph: null,
  shot_speed_kph: null,
  line: null,
  length: null,
  projected_runs: null,
  runs: null,
  is_wicket: false,
  wagon_deg: null,
  tracker_note: null,
  uploaded_at: '2026-12-11T12:00:00Z',
  ...over,
});

describe('Net Lab scorecard', () => {
  it('names balls the way a scorebook does', () => {
    expect(ballLabel(0)).toBe('1.1');
    expect(ballLabel(5)).toBe('1.6');
    expect(ballLabel(6)).toBe('2.1');
  });

  it('counts overs, wickets and run rate from the balls that count', () => {
    const card = scorecard([
      { scoredRuns: 4, wicket: false },
      { scoredRuns: 1, wicket: false },
      { scoredRuns: 0, wicket: true },
    ]);
    expect(card).toMatchObject({ runs: 5, wickets: 1, overs: '0.3', balls: 3 });
    expect(card.runRate).toBe(runRate(5, 3));
    expect(oversText(6)).toBe('1.0');
    expect(oversText(0)).toBe('0.0');
    expect(runRate(12, 0)).toBe('0.00');
  });

  it('prefers the runs a player set over the projected ones', () => {
    expect(scoredRuns(1, 4)).toBe(1);
    expect(scoredRuns(null, 6)).toBe(6);
    expect(scoredRuns(null, null)).toBe(0);
  });

  it('closes a fixed session at the end of the overs and an open one at 30 minutes', () => {
    expect(sessionClosed({ overs: '1', endsAt: null, ballCount: 6 }, new Date())).toMatch(/complete/);
    expect(sessionClosed({ overs: '1', endsAt: null, ballCount: 5 }, new Date())).toBeNull();
    const now = new Date('2026-12-11T12:30:00Z');
    expect(sessionClosed({ overs: 'open', endsAt: '2026-12-11T12:00:00Z', ballCount: 2 }, now)).toMatch(/30 minutes/);
    expect(sessionClosed({ overs: 'open', endsAt: '2026-12-11T13:00:00Z', ballCount: 2 }, now)).toBeNull();
  });
});

describe('Net Lab pitch and wagon', () => {
  it('puts a right-hander off side on the left and mirrors a left-hander', () => {
    const rhb = pitchPoint('off', 'good', 'RHB');
    const lhb = pitchPoint('off', 'good', 'LHB');
    expect(rhb.x).toBeLessThan(0.5);
    expect(lhb.x).toBeCloseTo(1 - rhb.x);
    expect(pitchPoint('off', 'yorker', 'RHB').y).toBeLessThan(pitchPoint('off', 'short', 'RHB').y);
  });

  it('sends a straight shot up the page and an off-side shot to the off side', () => {
    expect(wagonEnd(0, 'RHB', 10).y).toBeCloseTo(-10);
    expect(wagonEnd(0, 'RHB', 10).x).toBeCloseTo(0);
    expect(wagonEnd(90, 'RHB', 10).x).toBeGreaterThan(0);
    expect(wagonEnd(90, 'LHB', 10).x).toBeLessThan(0);
  });

  it('colours a wicket ahead of the runs', () => {
    expect(outcomeColour(4, true)).toBe('#F87171');
    expect(outcomeColour(4, false)).toBe('#EFC84A');
  });
});

describe('Net Lab session view', () => {
  const session: SessionRow = {
    id: 'session-1',
    over_choice: '1',
    handedness: 'RHB',
    camera_end: 'bowler',
    started_at: '2026-12-11T12:00:00Z',
    ends_at: null,
  };

  it('hides a clip that never finished uploading and places a read ball', () => {
    expect(toBall(ball({ uploaded_at: null }), 'RHB', null)).toBeNull();
    const view = toBall(ball({
      line: 'middle',
      length: 'good',
      ball_speed_kph: '128.4',
      shot_speed_kph: 90,
      projected_runs: 4,
      wagon_deg: 20,
      analysis_state: 'ready',
    }), 'RHB', 'https://example.test/clip');
    expect(view).toMatchObject({
      label: '1.1',
      state: 'ready',
      ballSpeedKph: 128.4,
      shotSpeedKph: 90,
      scoredRuns: 4,
      lineLabel: 'Middle',
      lengthLabel: 'Good',
      clipUrl: 'https://example.test/clip',
    });
    expect(view?.pitch).toEqual(pitchPoint('middle', 'good', 'RHB'));
  });

  it('builds the card from uploaded balls only', () => {
    const one = toBall(ball({ runs: 2, is_wicket: false }), 'RHB', null);
    const built = toSession(session, one ? [one] : []);
    expect(built?.score).toMatchObject({ runs: 2, wickets: 0, overs: '0.1' });
    expect(built?.full).toBe(false);
    expect(clipType('video/webm;codecs=vp8')).toBe('video/webm');
    expect(clipType('video/avi')).toBeNull();
  });
});
