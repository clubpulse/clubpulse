import { coachMaySeeStudent, ownOrDeny, parentMaySeeChild, squadPlayersFromBookings, stillsAllowed, stillsJuniorFromLock } from '@/lib/reports/access';

describe('report access control', () => {
  it('lets a player download only their own report', () => {
    expect(ownOrDeny('p1', 'p1')).toEqual({ ok: true, subjectId: 'p1' });
    expect(ownOrDeny('p1', 'p2')).toMatchObject({ ok: false, status: 403 });
    expect(ownOrDeny('p1', null)).toMatchObject({ ok: false, status: 404 });
  });

  it('lets a coach download a booked student, and refuses a stranger', () => {
    expect(coachMaySeeStudent({ coachId: 'c1', playerId: 'p1', hasBooking: true, playerJunior: false, coachAccess: 'full' })).toEqual({ ok: true, subjectId: 'p1' });
    expect(coachMaySeeStudent({ coachId: 'c1', playerId: 'p1', hasBooking: false, playerJunior: false, coachAccess: 'full' })).toMatchObject({ ok: false, status: 403 });
  });

  it('refuses a coach with limited DBS access for an under-18', () => {
    expect(coachMaySeeStudent({ coachId: 'c1', playerId: 'j1', hasBooking: true, playerJunior: true, coachAccess: 'limited' })).toMatchObject({ ok: false, status: 403 });
    expect(coachMaySeeStudent({ coachId: 'c1', playerId: 'j1', hasBooking: true, playerJunior: true, coachAccess: 'full' })).toEqual({ ok: true, subjectId: 'j1' });
  });

  it('lets a parent download only a verified linked child', () => {
    expect(parentMaySeeChild({ parentId: 'par', childId: 'ch', verified: true, linkedUserId: 'u1' })).toEqual({ ok: true, subjectId: 'u1' });
    expect(parentMaySeeChild({ parentId: 'par', childId: 'ch', verified: false, linkedUserId: 'u1' })).toMatchObject({ ok: false, status: 403 });
    expect(parentMaySeeChild({ parentId: 'par', childId: 'ch', verified: true, linkedUserId: null })).toMatchObject({ ok: false, status: 404 });
  });

  it('hides junior stills from coach and parent unless photo consent is given', () => {
    expect(stillsAllowed({ junior: true, photoConsent: false, viewer: 'coach' })).toBe(false);
    expect(stillsAllowed({ junior: true, photoConsent: true, viewer: 'parent' })).toBe(true);
    expect(stillsAllowed({ junior: true, photoConsent: false, viewer: 'player' })).toBe(true);
    expect(stillsAllowed({ junior: true, photoConsent: true, viewer: 'coach' })).toBe(true);
    expect(stillsAllowed({ junior: false, photoConsent: false, viewer: 'coach' })).toBe(true);
  });

  it('fails closed for stills when age or consent is unknown', () => {
    expect(stillsJuniorFromLock({ junior: false, locked: true, reason: 'needs_dob' })).toBeNull();
    expect(stillsJuniorFromLock({ junior: false, locked: false, reason: 'needs_dob' })).toBe(false);
    expect(stillsJuniorFromLock({ junior: true, locked: true, reason: 'needs_parent' })).toBe(true);
    expect(stillsAllowed({ junior: null, photoConsent: true, viewer: 'coach' })).toBe(true);
    expect(stillsAllowed({ junior: null, photoConsent: false, viewer: 'coach' })).toBe(false);
    expect(stillsAllowed({ junior: null, photoConsent: null, viewer: 'parent' })).toBe(false);
    expect(stillsAllowed({ junior: true, photoConsent: null, viewer: 'coach' })).toBe(false);
    expect(stillsAllowed({ junior: null, photoConsent: null, viewer: 'player' })).toBe(true);
  });

  it('counts only confirmed or completed bookings for a squad report', () => {
    expect(squadPlayersFromBookings([
      { player_user_id: 'p-confirmed', status: 'confirmed' },
      { player_user_id: 'p-completed', status: 'completed' },
      { player_user_id: 'p-pending', status: 'pending' },
      { player_user_id: 'p-noshow', status: 'no_show' },
      { player_user_id: 'p-cancelled', status: 'cancelled' },
      { player_user_id: 'p-confirmed', status: 'completed' },
      { player_user_id: 'p-mixed', status: 'pending' },
      { player_user_id: 'p-mixed', status: 'confirmed' },
    ])).toEqual([
      { playerId: 'p-confirmed', sessions: 2 },
      { playerId: 'p-completed', sessions: 1 },
      { playerId: 'p-mixed', sessions: 1 },
    ]);
  });
});
