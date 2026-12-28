// Recommendations must not point at a feature the person cannot use.
//
// Wellness and Coach AI are refused for under-18 and unknown-age accounts (adult-features.ts) and some features are parked
// (lib/nav/menu.ts). This module is the one place that decides whether a suggestion that leads there may be shown. It only
// FILTERS what is offered. It does not change what anything pays, never awards for an unavailable activity, and never touches
// Scores already earned.

import { isParkedPath } from '@/lib/nav/menu';

/** Routes that lead to Wellness or Coach AI, web and native. A suggestion whose link starts with one of these is restricted. */
export const RESTRICTED_ROUTES = [
  '/wellness', '/wellbeing', '/companion', '/warmup',
  '/(tabs)/wellness', '/(tabs)/companion',
] as const;

export function isRestrictedRoute(href: string | null | undefined): boolean {
  if (!href) return false;
  const path = href.split(/[?#]/)[0].toLowerCase();
  return RESTRICTED_ROUTES.some((r) => path === r || path.startsWith(`${r}/`));
}

/** True when a suggestion may be shown to this person: not restricted for them, and not parked. */
export function recommendationAllowed(href: string | null | undefined, adultFeaturesOpen: boolean): boolean {
  if (!href) return true;
  if (isRestrictedRoute(href) && !adultFeaturesOpen) return false;
  return !isParkedPath(href.split(/[?#]/)[0]);
}

export function filterRecommendations<T extends { href?: string | null }>(items: readonly T[], adultFeaturesOpen: boolean): T[] {
  return items.filter((i) => recommendationAllowed(i.href, adultFeaturesOpen));
}
