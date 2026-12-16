// Who may open a ball's own clip. The owner, and a coach who is linked to that player by a booking. Nobody else.
// The under-18 consent lock and the coach's DBS check are the same ones the rest of the app uses; this only decides, it never relaxes them.

export type ReplayAccessInput = {
  viewerId: string;
  ownerId: string;
  /** The viewer has a booking (not cancelled) with the owner as a coach. */
  coachLinked: boolean;
  /** The owner is a junior. */
  ownerJunior: boolean;
  /** The viewer's coach access: 'full' when a DBS check is valid. */
  coachAccess: 'full' | 'limited' | null;
  /** The owner's account is locked (no junior consent). Applies to the owner viewing, and to a coach viewing them. */
  ownerLocked: boolean;
};

export type ReplayAccess = { ok: true; as: 'owner' | 'coach' } | { ok: false; status: 403 | 404; error: string };

export function replayAccess(i: ReplayAccessInput): ReplayAccess {
  if (i.ownerLocked) return { ok: false, status: 403, error: 'This clip is locked until consent is in place.' };
  if (i.viewerId === i.ownerId) return { ok: true, as: 'owner' };
  if (!i.coachLinked) return { ok: false, status: 404, error: 'Ball not found.' };
  if (i.ownerJunior && i.coachAccess !== 'full') return { ok: false, status: 403, error: 'A valid DBS check is needed to see a junior\'s clip.' };
  return { ok: true, as: 'coach' };
}
