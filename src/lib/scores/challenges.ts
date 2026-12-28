import type { Challenge } from '@/lib/types/scores-engine';
import { isRestrictedRoute } from '@/lib/safeguarding/restricted-recommendations';

// Kept out of the 'use server' actions file: a server-action module may only export async functions.
export const CHALLENGES: Array<Omit<Challenge, 'done' | 'claimed'>> = [
  { key: 'availability', icon: 'calendar', title: 'Set your availability', detail: 'Reply to a fixture this week', href: '/availability' },
  { key: 'coaching',     icon: 'movie-camera', title: 'Record an AI coaching session', detail: 'Analyse a batting clip this week', href: '/analyse' },
  { key: 'gut_feeling',  icon: 'crystal-ball', title: 'Call a result on Gut Feeling', detail: 'Make a prediction this week', href: '/gut-feeling' },
  { key: 'pitch',        icon: 'cyclone', title: 'Predict the pitch', detail: 'Vote on Curse the Pitch this week', href: '/curse-the-pitch' },
  { key: 'wellbeing',    icon: 'green-heart', title: 'Do your wellbeing check-in', detail: 'A private check-in, once a week', href: '/wellbeing' },
];

/** The weekly challenges this person may be offered. The wellbeing check-in is a Wellness feature: it is left out for under-18 and unknown-age accounts. */
export function challengesFor(adultFeaturesOpen: boolean): typeof CHALLENGES {
  return CHALLENGES.filter((c) => adultFeaturesOpen || !isRestrictedRoute(c.href));
}
