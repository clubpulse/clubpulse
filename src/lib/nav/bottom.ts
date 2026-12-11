// The phone tab bar on the website. It follows the role Home is showing, the same five jobs as the app.
// A junior has no Community tab. Fixtures come back only behind their flag, and only for a player.

import { fixturesEnabled } from '@/lib/flags';
import type { Audience } from './menu';
import type { PageRole } from './role-pages';

export type BottomLink = { href: string; label: string; icon: string };

const HOME: BottomLink = { href: '/dashboard', label: 'Home', icon: '🏠' };
const ANALYSIS: BottomLink = { href: '/technique', label: 'Analysis', icon: '🎯' };
const ACADEMY: BottomLink = { href: '/academy', label: 'Academy', icon: '📚' };
const WELLNESS: BottomLink = { href: '/wellness', label: 'Wellness', icon: '🧡' };
const COMMUNITY: BottomLink = { href: '/community', label: 'Community', icon: '🤝' };
const FIXTURES: BottomLink = { href: '/match-day', label: 'Fixtures', icon: '🏟️' };

const PLAYER: BottomLink[] = [HOME, ANALYSIS, COMMUNITY, WELLNESS, ACADEMY];
const COACH: BottomLink[] = [
  HOME,
  { href: '/analyse', label: 'Clips', icon: '🎥' },
  { href: '/form-guide', label: 'Students', icon: '👥' },
  { href: '/coaching?tab=coach', label: 'Sessions', icon: '🗓️' },
  COMMUNITY,
];
const PARENT: BottomLink[] = [
  HOME,
  { href: '/parent/juniors', label: 'Children', icon: '👪' },
  WELLNESS,
  { href: '/parent/concern', label: 'Safety', icon: '🛡️' },
  COMMUNITY,
];
const ADMIN: BottomLink[] = [
  HOME,
  { href: '/admin/club/members', label: 'Members', icon: '👥' },
  { href: '/admin/club/coaches', label: 'Coaches', icon: '🎓' },
  { href: '/admin/club/safeguarding', label: 'Welfare', icon: '🛡️' },
  COMMUNITY,
];

function infer(audience: Audience): PageRole {
  if (audience.junior || audience.roles.includes('player')) return 'player';
  if (audience.roles.includes('coach')) return 'coach';
  if (audience.roles.includes('parent')) return 'parent';
  if (audience.admin) return 'admin';
  return 'player';
}

export function bottomLinksFor(audience: Audience, viewed?: PageRole | null): BottomLink[] {
  const role = !viewed || viewed === 'volunteer' ? infer(audience) : viewed;
  const links = role === 'coach' ? [...COACH] : role === 'parent' ? [...PARENT] : role === 'admin' ? [...ADMIN] : [...PLAYER];
  if (role === 'player' && audience.junior) {
    const i = links.findIndex((l) => l.href === '/community');
    if (i >= 0) links.splice(i, 1);
  }
  if (role === 'player' && fixturesEnabled()) links.splice(1, 0, FIXTURES);
  return links;
}
