// Which earning suggestions may be offered, decided in code. The model is told only about the allowed paths, and whatever it
// returns is checked again here, so a prompt instruction is never the only protection. Filtering only: no Scores amount, rule or
// reward changes.

import { recommendationAllowed } from '@/lib/safeguarding/restricted-recommendations';

export type EarningPath = { id: string; label: string; range: string; href: string };

export const EARNING_PATHS: readonly EarningPath[] = [
  { id: 'log_performance', label: 'Log a performance session', range: '25-100 Scores', href: '/companion' },
  { id: 'volunteer', label: 'Volunteer for club event', range: '50-150 Scores', href: '/admin/club/volunteers' },
  { id: 'refer_friend', label: 'Refer a friend to SHIFTUP', range: '200 Scores', href: '/profile' },
  { id: 'sync_steps', label: 'Sync daily steps', range: '5-20 Scores/day', href: '/profile' },
  { id: 'onboarding', label: 'Complete onboarding', range: '50 Scores', href: '/profile/edit' },
];

/** The paths this person may be offered: not restricted for their age, not parked. */
export function earningPathsFor(adultFeaturesOpen: boolean): EarningPath[] {
  return EARNING_PATHS.filter((p) => recommendationAllowed(p.href, adultFeaturesOpen));
}

export type NudgeLike = { id: string; href?: string | null };

/** Drops any suggestion whose link is restricted or parked, or is not one of the allowed paths. A link-less suggestion is kept only when `allowNoLink`. */
export function sanitizeNudges<T extends NudgeLike>(nudges: readonly T[], adultFeaturesOpen: boolean, allowNoLink = false): T[] {
  const allowed = new Set(earningPathsFor(adultFeaturesOpen).map((p) => p.href));
  return nudges.filter((n) => (n.href ? allowed.has(n.href) && recommendationAllowed(n.href, adultFeaturesOpen) : allowNoLink));
}
