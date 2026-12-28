import { analysisCountText, analysisHref, fixtureItems, mergeSchedule, upcomingBookingItems } from '../player-home';
import { displayMetricLabel } from '@/lib/analysis/terminology';

describe('player home data rules', () => {
  it('opens the session report when a clip has a session, else the one-ball report', () => {
    expect(analysisHref({ id: 'a1', session_id: 's1' })).toBe('/sessions/s1');
    expect(analysisHref({ id: 'a1', session_id: null })).toBe('/sessions/r-a1');
    expect(analysisHref({ id: 'a1' })).toBe('/sessions/r-a1');
  });
  it('labels the count window instead of capping silently', () => {
    expect(analysisCountText(12, 12).sub).toMatch(/All your saved/);
    expect(analysisCountText(80, 30)).toEqual({ value: '80', sub: 'Your latest 30 are used for the assessment' });
  });
  it('lists only live bookings from today on, never a link to a parked page', () => {
    const items = upcomingBookingItems([
      { id: '1', session_date: '2026-12-30', session_time: '18:30:00', status: 'confirmed' },
      { id: '2', session_date: '2026-12-20', status: 'confirmed' },
      { id: '3', session_date: '2026-12-31', status: 'cancelled' },
    ], '2026-12-28');
    expect(items.map((i) => i.key)).toEqual(['booking-1']);
    expect(items[0].time).toBe('18:30');
    expect(items[0].href).not.toBe('/availability');
  });
  it('lists no fixtures while the fixtures feature is closed', () => {
    expect(fixtureItems([{ id: 'f', match_date: '2026-12-30', opponent: 'X' }], false)).toEqual([]);
    expect(fixtureItems([{ id: 'f', match_date: '2026-12-30', opponent: 'X' }], true)).toHaveLength(1);
  });
  it('merges soonest first', () => {
    const b = upcomingBookingItems([{ id: '1', session_date: '2026-12-31', status: 'pending' }], '2026-12-28');
    const f = fixtureItems([{ id: 'f', match_date: '2026-12-29' }], true);
    expect(mergeSchedule(b, f).map((i) => i.kind)).toEqual(['fixture', 'booking']);
  });
});

describe('analysis terminology', () => {
  it('describes the elbow angle, never straightness or legality', () => {
    expect(displayMetricLabel('armStraightness', 'Bowling arm straightness')).toBe('Bowling elbow angle');
    expect(displayMetricLabel('other', 'Saved label')).toBe('Saved label');
  });
});
