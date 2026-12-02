// The four launch Home cards. The text comes from the server (GET /api/home/cards, the same builders the website
// uses), so the app never words a card itself. This file only says where a card's button goes.

import type { PageRole, Target } from './rolePages';

export type HomeCard = { key: string; title: string; headline: string; detail: string; href: string; cta: string; empty: boolean };

/** What the top of Home calls each role. */
export const ROLE_NAME: Record<PageRole, string> = { player: 'Player', coach: 'Coach', parent: 'Parent', admin: 'Club Admin' };

const analyse: Target = { web: '/analyse', title: 'Analyse', camera: true };

// A card's href is a website path. These are the app's own screens for each one, or the web page in the in-app view.
const TARGETS: Record<string, Target> = {
  '/wellbeing': { screen: '/warmup/readiness' },
  '/wellness/team': { screen: '/(tabs)/wellness' },
  '/analyse': analyse,
  '/academy/plan': { screen: '/academy-plan' },
  '/play': { screen: '/rewards' },
  '/profile': { screen: '/(tabs)/profile' },
  '/coaching-history': { web: '/coaching-history', title: 'Coaching history' },
  '/coaching?tab=coach': { web: '/coaching?tab=coach', title: 'Coaching' },
  '/parent': { screen: '/safeguarding' },
  '/parent/concern': { screen: '/safeguarding' },
  '/admin/club/members': { screen: '/(tabs)/club' },
  '/admin/club/safeguarding': { screen: '/(tabs)/club' },
};

/** Where a card's button goes, or null when the app has nowhere for it (the card then shows without a button). */
export const cardTarget = (href: string): Target | null => TARGETS[href] ?? TARGETS[href.split('?')[0]] ?? null;
