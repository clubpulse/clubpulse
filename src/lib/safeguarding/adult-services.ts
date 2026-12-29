// Pure. Adult-only commercial services: who may use them, and the inventory of every service the menus already
// mark `adult: true`. Hiding a menu link is never the control: the server decides, using the decision below.
//
// Owner decision (RC2): server-side eligibility enforcement is approved for the EXISTING adult-only commercial
// services. This adds no new age rule to any feature that is not already designated adult-only. Adults keep
// their access. Wellness has its own table (src/lib/wellness/eligibility.ts) and is not touched by this one.
import type { LockState } from '@/lib/account/lock';

export type AdultDecision =
  | { allowed: true; reason: 'ok'; message: null }
  | { allowed: false; reason: 'junior' | 'age_unknown'; message: string };

export const ADULT_SERVICE_MESSAGES = {
  junior: 'This is for people aged 18 or over. A parent or guardian can use it from their own account.',
  age_unknown: 'Add your date of birth to your profile to use this.',
} as const;

/**
 * Pure. Takes the account's existing lock state (src/lib/account/lock.ts), which already decides who counts as a
 * junior: a club's junior mark wins, otherwise the date of birth. No date of birth and no club adult mark fails
 * closed, because adulthood cannot be shown. Everyone else is allowed.
 */
export function adultServiceDecision(lock: Pick<LockState, 'junior' | 'locked' | 'reason'>): AdultDecision {
  if (lock.junior) return { allowed: false, reason: 'junior', message: ADULT_SERVICE_MESSAGES.junior };
  if (lock.locked && lock.reason === 'needs_dob') return { allowed: false, reason: 'age_unknown', message: ADULT_SERVICE_MESSAGES.age_unknown };
  return { allowed: true, reason: 'ok', message: null };
}

export type Enforcement =
  /** Added in RC2-B: checked on the server in the pages and handlers listed. */
  | 'server_enforced'
  /** Already checked on the server before RC2-B. Listed so the inventory is complete. */
  | 'server_enforced_existing'
  /** Designated adult in a menu, but not a commercial service. Not wired: owner decision needed. */
  | 'not_enforced_pending_owner';

export type AdultService = {
  id: string;
  label: string;
  /** Web path prefixes and phone-app routes this service answers to. */
  paths: string[];
  kind: 'commercial' | 'club_record' | 'community' | 'club_page' | 'membership';
  enforcement: Enforcement;
  /** Where the server check sits. */
  where: string[];
  note?: string;
};

export const ADULT_SERVICES: AdultService[] = [
  { id: 'charity', label: 'Charity', paths: ['/charity'], kind: 'commercial', enforcement: 'server_enforced', where: ['page /charity', 'action donateToCharity'] },
  { id: 'fee_offset', label: 'Fee Offset', paths: ['/fee-offset'], kind: 'commercial', enforcement: 'server_enforced', where: ['page /fee-offset', 'action applyFeeOffset'] },
  { id: 'community_pot', label: 'Community Pot', paths: ['/community-pot'], kind: 'commercial', enforcement: 'server_enforced', where: ['page /community-pot', 'actions contributeToPot, voteOnProposal'] },
  { id: 'sponsor_a_kid', label: 'Sponsor a Kid', paths: ['/sponsor-a-kid'], kind: 'commercial', enforcement: 'server_enforced', where: ['page /sponsor-a-kid', 'action createSponsorship'], note: 'Sponsors pay. The sponsored junior is not the buyer.' },
  { id: 'deals_store', label: 'Deals and discounts, Store (phone app)', paths: ['/deals', '/store'], kind: 'commercial', enforcement: 'server_enforced', where: ['GET and POST /api/awin/deals'], note: 'The route is also dark until AWIN_DEALS_ENABLED is set.' },
  { id: 'finance', label: 'Finance', paths: ['/finance'], kind: 'club_record', enforcement: 'server_enforced', where: ['page /finance'], note: 'Page only. The finance actions are shared with club administration and are governed by row-level security.' },
  { id: 'raffle', label: 'Raffle', paths: ['/raffle'], kind: 'commercial', enforcement: 'server_enforced', where: ['page /raffle', 'action buyTickets (existing is_adult_player check)'] },
  { id: 'scratch_cards', label: 'Scratch Cards', paths: ['/scratch-cards'], kind: 'commercial', enforcement: 'server_enforced_existing', where: ['reveal in src/lib/scratch/service.ts (is_adult_player)', 'POST /api/scratch-cards/reveal', 'paid cards switched off'] },
  { id: 'small_group', label: 'Small-group sessions', paths: ['/small-group'], kind: 'commercial', enforcement: 'server_enforced_existing', where: ['startCheckout in src/lib/payments/checkout.ts (a junior never pays)'], note: 'The session list stays readable by a junior so a parent can book for them.' },
  { id: 'transfer_window', label: 'Transfer Window', paths: ['/transfer-window'], kind: 'membership', enforcement: 'not_enforced_pending_owner', where: [], note: 'A move between clubs, not a payment. A junior may need a parent to arrange one. Owner to say whether it is adult-only.' },
  { id: 'travel', label: 'Travel', paths: ['/travel'], kind: 'membership', enforcement: 'not_enforced_pending_owner', where: [], note: 'Logs miles and earns Scores. Not a payment. Owner to say whether a junior may log travel.' },
  { id: 'points_table', label: 'Points Table', paths: ['/points'], kind: 'club_page', enforcement: 'not_enforced_pending_owner', where: [], note: 'A read-only league table.' },
  { id: 'clubhouse', label: 'Clubhouse', paths: ['/clubhouse'], kind: 'club_page', enforcement: 'not_enforced_pending_owner', where: [], note: 'A read-only club page.' },
  { id: 'community_adult', label: 'Community: Feed, Net Challenges, Find a Coach, Looking for players', paths: ['/community/feed', '/community/challenges', '/net-challenges', '/community/partnerships', '/community/find-coach', '/community/shortages'], kind: 'community', enforcement: 'not_enforced_pending_owner', where: [], note: 'Governed by the existing Community age and consent controls (src/lib/community/age.ts and the Community flags), which this stream does not change.' },
];

const normalise = (p: string): string => p.split('?')[0];

/** Pure. The service a path belongs to, or null. Used by the inventory test. */
export function adultServiceForPath(path: string): AdultService | null {
  const p = normalise(path);
  return ADULT_SERVICES.find((s) => s.paths.some((x) => p === x || p.startsWith(`${x}/`))) ?? null;
}
