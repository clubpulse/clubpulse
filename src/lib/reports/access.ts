// Who may download which report. Pure decisions, so tests can cover player, coach, parent, stranger,
// unverified parent link and a coach with limited DBS access without a database.

export type ReportKind = 'analysis' | 'progress' | 'net-lab' | 'squad' | 'parent' | 'session-progress' | 'wellness';

export type AccessOk = { ok: true; subjectId: string };
export type AccessNo = { ok: false; status: 403 | 404; error: string };
export type Access = AccessOk | AccessNo;

const deny = (status: 403 | 404, error: string): AccessNo => ({ ok: false, status, error });

export function ownOrDeny(viewerId: string, ownerId: string | null | undefined): Access {
  if (!ownerId) return deny(404, 'That report was not found.');
  if (viewerId !== ownerId) return deny(403, 'You can download only your own reports.');
  return { ok: true, subjectId: ownerId };
}

export function coachMaySeeStudent(input: {
  coachId: string;
  playerId: string;
  hasBooking: boolean;
  playerJunior: boolean;
  coachAccess: 'full' | 'limited';
}): Access {
  if (!input.playerId) return deny(404, 'That report was not found.');
  if (input.coachId === input.playerId) return { ok: true, subjectId: input.playerId };
  if (!input.hasBooking) return deny(403, 'You can see progress only for players you have a confirmed session with.');
  if (input.playerJunior && input.coachAccess === 'limited') {
    return deny(403, 'You can work with this student once your DBS check is verified.');
  }
  return { ok: true, subjectId: input.playerId };
}

/** Wellness reports: adults download their own. Juniors never download their own; only a verified guardian may.
 *  Coaches and clubs never get this report. */
export function wellnessReportAccess(input: {
  viewerId: string;
  subjectId: string;
  subjectJunior: boolean;
  viewerIsCoach: boolean;
  parentVerified: boolean;
}): Access {
  if (!input.subjectId) return deny(404, 'That report was not found.');
  if (input.viewerIsCoach && input.viewerId !== input.subjectId) {
    return deny(403, 'Coaches and clubs do not get this report.');
  }
  if (input.viewerId === input.subjectId) {
    if (input.subjectJunior) return deny(403, 'This report is for your parent or guardian.');
    return { ok: true, subjectId: input.subjectId };
  }
  if (!input.parentVerified) return deny(403, 'This junior is not linked to your account yet.');
  if (!input.subjectJunior) return deny(403, 'You can download only a linked junior\'s Wellness report.');
  return { ok: true, subjectId: input.subjectId };
}

export function parentMaySeeChild(input: {
  parentId: string;
  childId: string;
  verified: boolean;
  linkedUserId: string | null;
}): Access {
  if (!input.childId) return deny(404, 'That report was not found.');
  if (!input.verified) return deny(403, 'This junior is not linked to your account yet.');
  if (!input.linkedUserId) return deny(404, 'This junior has no SHIFTUP account linked yet.');
  return { ok: true, subjectId: input.linkedUserId };
}

/** Confirmed relationship for coach reports: pending, cancelled and no-show bookings do not count. */
export const CONFIRMED_COACH_BOOKING_STATUSES = ['confirmed', 'completed'] as const;

export function isConfirmedCoachBooking(status: string): boolean {
  return status === 'confirmed' || status === 'completed';
}

export function squadPlayersFromBookings(
  bookings: Array<{ player_user_id: string; status: string }>,
): Array<{ playerId: string; sessions: number }> {
  const confirmed = bookings.filter((b) => isConfirmedCoachBooking(b.status));
  const ids = [...new Set(confirmed.map((b) => b.player_user_id))];
  return ids.map((playerId) => ({
    playerId,
    sessions: confirmed.filter((b) => b.player_user_id === playerId).length,
  }));
}

/**
 * Junior flag for stills. Unknown age is not treated as an adult: a missing date of birth stays closed
 * unless a club has already marked every active membership adult.
 */
export function stillsJuniorFromLock(lock: { junior: boolean; locked: boolean; reason: string | null }): boolean | null {
  if (lock.junior) return true;
  if (lock.reason === 'needs_dob' && lock.locked) return null;
  return false;
}

export function stillsAllowed(input: { junior: boolean | null; photoConsent: boolean | null; viewer: 'player' | 'coach' | 'parent' }): boolean {
  if (input.viewer === 'player') return true;
  if (input.junior === false) return true;
  return input.photoConsent === true;
}
