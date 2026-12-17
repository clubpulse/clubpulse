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
  | 'chat'
  | 'calendar'
  | 'shield'
  | 'shield-checkmark';

export type RoleTab = { name: string; title: string; icon: TabIcon; color: string; /** Never shown to an under-18 account, as on the website (src/lib/nav/hubs.ts) */ hideForJunior?: boolean };

const HOME: RoleTab = { name: 'index', title: 'Home', icon: 'home', color: '#60A5FA' };
// A coach's first tab is Students (their home), so Home is reached from there.
const HOME_COACH: RoleTab = { name: 'students', title: 'Students', icon: 'people', color: '#F97316' };

const PLAYER: RoleTab[] = [
  HOME,
  { name: 'technique', title: 'Analysis', icon: 'analytics', color: '#FBBF24' },
  { name: 'learn', title: 'Academy', icon: 'school', color: '#2DD4BF' },
  { name: 'wellness', title: 'Wellness', icon: 'heart', color: '#F472B6', hideForJunior: true },
  { name: 'community', title: 'Community', icon: 'people', color: '#60A5FA', hideForJunior: true },
];

const COACH: RoleTab[] = [
  HOME_COACH,
  { name: 'clips', title: 'Reviews', icon: 'film', color: '#F97316' },
  { name: 'sessions', title: 'Sessions', icon: 'calendar', color: '#F97316' },
  { name: 'messages', title: 'Messages', icon: 'chat', color: '#F97316' },
  { name: 'community', title: 'Community', icon: 'people', color: '#60A5FA' },
];

const PARENT: RoleTab[] = [
  { name: 'children', title: 'My Juniors', icon: 'people', color: '#A78BFA' },
  { name: 'progress', title: 'Progress', icon: 'analytics', color: '#A78BFA' },
  { name: 'messages', title: 'Messages', icon: 'chat', color: '#A78BFA' },
  { name: 'community', title: 'Community', icon: 'people', color: '#60A5FA' },
  { name: 'safety', title: 'Safety', icon: 'shield-checkmark', color: '#A78BFA' },
];

const ADMIN: RoleTab[] = [
  HOME,
  { name: 'club', title: 'Members', icon: 'people', color: '#F87171' },
  { name: 'coaches', title: 'Coaches', icon: 'school', color: '#F97316' },
  { name: 'welfare', title: 'Welfare', icon: 'shield', color: '#F87171' },
  { name: 'community', title: 'Community', icon: 'people', color: '#60A5FA' },
];

/** Tab screens that belong to one role's footer. Profile and the rest stay off the bar. Coaches start on Students, parents on My Juniors. */
export function tabsFor(role: PageRole | null, opts: { junior?: boolean } = {}): RoleTab[] {
  const all = role === 'coach' ? COACH : role === 'parent' ? PARENT : role === 'admin' ? ADMIN : PLAYER;
  return all.filter((t) => !(opts.junior && t.hideForJunior));
}

/** Every tab file that can appear on a footer, so the layout can hide the rest. */
export const ROLE_TAB_NAMES = [...new Set([...PLAYER, ...COACH, ...PARENT, ...ADMIN].map((t) => t.name))];
