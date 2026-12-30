// Who may download which report. Pure decisions, so tests can cover player, coach, parent, stranger,
// unverified parent link and a coach with limited DBS access without a database.

export type ReportKind = 'analysis' | 'progress' | 'net-lab' | 'squad' | 'parent' | 'session-progress';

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

export function stillsAllowed(input: { junior: boolean; photoConsent: boolean | null; viewer: 'player' | 'coach' | 'parent' }): boolean {
  if (input.viewer === 'player') return true;
  if (!input.junior) return true;
  return input.photoConsent === true;
}
