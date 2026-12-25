// The four launch Home cards. The text comes from the server (GET /api/home/cards, the same builders the website
// uses), so the app never words a card itself. This file only says where a card's button goes.

import type { PageRole, Target } from './rolePages';

export type HomeCard = { key: string; title: string; headline: string; detail: string; href: string; cta: string; empty: boolean };

/** What the top of Home calls each role. */
export const ROLE_NAME: Record<PageRole, string> = { player: 'Player', coach: 'Coach', parent: 'Parent', admin: 'Club Admin' };

const analyse: Target = { screen: '/analyse' };

// A card's href is a website path. These are the app's own screens for each one, or the web page in the in-app view.
const TARGETS: Record<string, Target> = {
  '/wellness': { screen: '/(tabs)/wellness/overview' },
  '/analyse': analyse,
  '/academy/plan': { screen: '/academy-plan' },
  '/play': { screen: '/rewards' },
  '/launch-scores': { screen: '/launch-scores' },
  '/profile': { screen: '/(tabs)/profile' },
  '/coaching-history': { screen: '/my-progress' },
  '/coaching?tab=coach': { web: '/coaching?tab=coach', title: 'Coaching' },
  '/analyse?reviews=1': { screen: '/(tabs)/clips' },
  '/community/notifications': { screen: '/(tabs)/messages' },
  '/parent': { screen: '/(tabs)/progress' },
  '/parent/juniors': { screen: '/(tabs)/children' },
  '/parent/juniors/new': { screen: '/register-child' },
  '/parent/progress': { screen: '/(tabs)/progress' },
  '/parent/safety': { screen: '/(tabs)/safety' },
  '/parent/concern': { screen: '/report-concern' },
  '/admin/club/members': { screen: '/(tabs)/club' },
  '/admin/club/safeguarding': { screen: '/(tabs)/club' },
};

/** Where a card's button goes, or null when the app has nowhere for it (the card then shows without a button). */
export const cardTarget = (href: string): Target | null => TARGETS[href] ?? TARGETS[href.split('?')[0]] ?? null;
