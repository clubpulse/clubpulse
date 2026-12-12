// The footer for the role someone is looking at. Each name is a real screen in app/(tabs).
// Player keeps the four pillars. The other roles get the screens that job actually uses.
// Welfare officer and committee work sits on the club admin screens: there is no separate role for them.

import type { PageRole } from './rolePages';

export type TabIcon =
  | 'home'
  | 'analytics'
  | 'people'
  | 'heart'
  | 'school'
  | 'film'
  | 'calendar'
  | 'shield'
  | 'shield-checkmark';

export type RoleTab = { name: string; title: string; icon: TabIcon; color: string };

const HOME: RoleTab = { name: 'index', title: 'Home', icon: 'home', color: '#F8509A' };

const PLAYER: RoleTab[] = [
  HOME,
  { name: 'technique', title: 'Analysis', icon: 'analytics', color: '#C6FF1A' },
  { name: 'community', title: 'Community', icon: 'people', color: '#F8509A' },
  { name: 'wellness', title: 'Wellness', icon: 'heart', color: '#F0E2BE' },
  { name: 'learn', title: 'Academy', icon: 'school', color: '#F0364F' },
];

const COACH: RoleTab[] = [
  HOME,
  { name: 'clips', title: 'Clips', icon: 'film', color: '#F97316' },
  { name: 'students', title: 'Students', icon: 'people', color: '#F97316' },
  { name: 'sessions', title: 'Sessions', icon: 'calendar', color: '#F97316' },
  { name: 'community', title: 'Community', icon: 'people', color: '#F8509A' },
];

const PARENT: RoleTab[] = [
  HOME,
  { name: 'children', title: 'Children', icon: 'people', color: '#A78BFA' },
  { name: 'wellness', title: 'Wellness', icon: 'heart', color: '#F0E2BE' },
  { name: 'safety', title: 'Safety', icon: 'shield-checkmark', color: '#A78BFA' },
  { name: 'community', title: 'Community', icon: 'people', color: '#F8509A' },
];

const ADMIN: RoleTab[] = [
  HOME,
  { name: 'club', title: 'Members', icon: 'people', color: '#F87171' },
  { name: 'coaches', title: 'Coaches', icon: 'school', color: '#F97316' },
  { name: 'welfare', title: 'Welfare', icon: 'shield', color: '#F87171' },
  { name: 'community', title: 'Community', icon: 'people', color: '#F8509A' },
];

/** Tab screens that belong to one role's footer. Home is always there. Profile and the rest stay off the bar. */
export function tabsFor(role: PageRole | null): RoleTab[] {
  switch (role) {
    case 'coach': return COACH;
    case 'parent': return PARENT;
    case 'admin': return ADMIN;
    default: return PLAYER;
  }
}

/** Every tab file that can appear on a footer, so the layout can hide the rest. */
export const ROLE_TAB_NAMES = [...new Set([...PLAYER, ...COACH, ...PARENT, ...ADMIN].map((t) => t.name))];
