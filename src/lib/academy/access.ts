// Who may see a junior's Academy, and who may coach them.
// Pure, so the checks can be tested without the database.
// A parent view needs a verified link, an under-18 child, and consent that has not been withdrawn.
// That matches the account lock: a verified parent counts as consent until general participation is withdrawn.

export type ConsentAction = 'granted' | 'withdrawn' | null;

export function parentMayViewJunior(input: {
  verifiedLink: boolean;
  /** Age in whole years, or null when there is no date of birth. */
  age: number | null;
  /** A club has marked this account as a junior. */
  clubJunior: boolean;
  latestConsent: ConsentAction;
}): { ok: true } | { ok: false; reason: 'not_linked' | 'not_junior' | 'consent_withdrawn' } {
  if (!input.verifiedLink) return { ok: false, reason: 'not_linked' };
  const under18 = input.clubJunior || (input.age !== null && input.age < 18);
  if (!under18) return { ok: false, reason: 'not_junior' };
  if (input.latestConsent === 'withdrawn') return { ok: false, reason: 'consent_withdrawn' };
  return { ok: true };
}

export const PARENT_VIEW_MESSAGE: Record<'not_linked' | 'not_junior' | 'consent_withdrawn', string> = {
  not_linked: 'This junior is not linked to you yet, or the link is still waiting to be verified.',
  not_junior: 'Academy for a parent is only for a linked child under 18.',
  consent_withdrawn: 'A parent or guardian has paused consent, so this Academy view is closed.',
};

/** A coach may assign and assess a player they share a club with as coach, or have a confirmed booking with. */
export function coachMayWorkWith(input: { sharedClubCoach: boolean; confirmedBooking: boolean }): boolean {
  return input.sharedClubCoach || input.confirmedBooking;
}
