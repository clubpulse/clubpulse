// Pure. The five items on the phone tab bar. The same five for every launch role: Home, Analysis, Academy,
// Wellness and Community. Profile is at the top of the screen, not here, and there is no Club or Fixtures tab at
// launch. A junior has no Community tab: the Community is for adults only, and its pages and API refuse them too.

import { clubTabEnabled, fixturesEnabled } from '@/lib/flags';
import type { Audience } from './menu';

export type BottomLink = { href: string; label: string; icon: string };

const HOME: BottomLink = { href: '/dashboard', label: 'Home', icon: '🏠' };
const ANALYSIS: BottomLink = { href: '/technique', label: 'Analysis', icon: '🎯' };
const ACADEMY: BottomLink = { href: '/academy', label: 'Academy', icon: '📚' };
const WELLNESS: BottomLink = { href: '/wellness', label: 'Wellness', icon: '🧡' };
const COMMUNITY: BottomLink = { href: '/community', label: 'Community', icon: '🤝' };
const FIXTURES: BottomLink = { href: '/match-day', label: 'Fixtures', icon: '🏟️' };
const CLUB: BottomLink = { href: '/admin/club', label: 'Club', icon: '🛡️' };

export function bottomLinksFor(audience: Audience): BottomLink[] {
  const links = [HOME, ANALYSIS, ACADEMY, WELLNESS];
  if (!audience.junior) links.push(COMMUNITY);
  // Off at launch: bring them back with NEXT_PUBLIC_FIXTURES_ENABLED / NEXT_PUBLIC_CLUB_TAB_ENABLED
  if (fixturesEnabled()) links.splice(1, 0, FIXTURES);
  if (clubTabEnabled() && audience.admin) links.push(CLUB);
  return links;
}
