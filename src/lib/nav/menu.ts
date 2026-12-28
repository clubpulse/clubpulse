// Pure. The signed-in menu: every page, the group it sits in, and who it is for.
// The groups follow the four pillars of the product (Analysis, Community, Wellness, Academy),
// with Match Day first (the club's Saturday) and Rewards running alongside: Scores are earned in every pillar.
// Hiding a link is for tidiness only. Each page still checks for itself who may open it.

import { clubPaymentsEnabled, clubTabEnabled, extraTabsEnabled, fixturesEnabled, FIXTURE_HREFS, LAUNCH_HREFS, PAYMENT_HREFS } from '@/lib/flags';

export type Role = 'player' | 'coach' | 'parent' | 'volunteer';

/** Who is signed in, as far as the menu cares. */
export type Audience = {
  roles: Role[];
  /** A junior account: nothing that is for adults only. */
  junior: boolean;
  /** Not eligible for Wellness and Coach AI: under 18 by any test (independent juniors included), or date of birth unknown. Set by getAudience. */
  featuresBlocked?: boolean;
  /** Runs a club: sees the club tools. The player side only if they also hold a player role. */
  admin: boolean;
  /** True when no role was on record and `player` was filled in so nobody has an empty menu. */
  defaulted?: boolean;
};

export type NavLink = {
  href: string;
  label: string;
  icon: string;
  /** Shown only to people holding one of these roles. Left out = everyone. */
  for?: Role[];
  /** Hidden from junior accounts. */
  adult?: boolean;
  /** Wellness and Coach AI: hidden from anyone not eligible for them (see adultFeaturesBlocked). */
  adultFeature?: boolean;
  /** A sub-heading inside a long group. Links with the same one sit together. */
  section?: string;
  /** One short line under the label on a pillar card. */
  hint?: string;
};

export type NavGroup = { key: string; label: string; icon: string; tint: string; adminOnly?: boolean; links: NavLink[] };

const PLAYING: Role[] = ['player', 'coach'];

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'matchday',
    label: 'Fixtures',
    icon: 'stadium',
    tint: '#22C55E',
    links: [
      { href: '/availability', label: 'Availability', icon: 'calendar', for: PLAYING },
      { href: '/match-day', label: 'Fixtures', icon: 'stadium' },
      { href: '/team-selection', label: 'Team Selection', icon: 'billed-cap', for: PLAYING },
      { href: '/gut-feeling', label: 'Gut Feeling', icon: 'high-voltage-sign' },
      { href: '/season-wrap', label: 'Season Wrap', icon: 'trophy', for: PLAYING },
    ],
  },
  {
    key: 'technique',
    label: 'Analysis',
    icon: 'direct-hit',
    tint: '#FBBF24',
    links: [
      { href: '/analyse', label: 'Analyse', icon: 'movie-camera', hint: 'Film or upload a clip', for: PLAYING },
      { href: '/small-group', label: 'Small-group sessions', icon: 'busts-in-silhouette', hint: 'Fixed-price group coaching', for: ['player', 'coach', 'parent'], adult: true },
      { href: '/coaching', label: 'Coaching', icon: 'graduation-cap', hint: 'Find and book a coach', for: ['player', 'coach', 'parent'] },
      { href: '/development', label: 'Development', icon: 'chart-with-upwards-trend', hint: 'Where your marks are heading', for: ['player'] },
      { href: '/player-report', label: 'Player Report', icon: 'bar-chart', hint: 'From your last 10 matches', for: PLAYING },
      { href: '/coaching-history', label: 'My Progress', icon: 'bar-chart', hint: 'Your technique over time', for: ['player'] },
      { href: '/coach/payouts', label: 'Payouts & Pricing', icon: 'banknote-with-pound-sign', hint: 'Price sheets, bank details, earnings', for: ['coach'] },
      { href: '/form-guide', label: 'Form Guide', icon: 'chart-with-upwards-trend', hint: "Your players' technique progress", for: ['coach'] },
      { href: '/highlights', label: 'Highlights', icon: 'clapper-board', hint: 'The best clips from a session', for: PLAYING, section: 'More' },
      { href: '/log-performance', label: 'Log Game', icon: 'clipboard', hint: 'Record how a game went', for: ['player'], section: 'More' },
      { href: '/mentor-match', label: 'Mentor Match', icon: 'handshake', hint: 'Find a mentor', for: PLAYING, section: 'More' },
      { href: '/opposition-intel', label: 'Opposition Intel', icon: 'sleuth-or-spy', hint: 'A short briefing before you play', for: PLAYING, section: 'More' },
      { href: '/cricket-cv', label: 'My Cricket CV', icon: 'page-facing-up', hint: 'Your playing record', for: PLAYING, section: 'More' },
    ],
  },
  {
    key: 'community',
    label: 'Community',
    icon: 'handshake',
    tint: '#60A5FA',
    links: [
      { href: '/noticeboard', label: 'Noticeboard', icon: 'pushpin', section: 'My club' },
      { href: '/dressing-room', label: 'Dressing Room', icon: 't-shirt', for: PLAYING, section: 'My club' },
      { href: '/club-bible', label: 'Club Bible', icon: 'open-book', section: 'My club' },
      { href: '/documents', label: 'Documents', icon: 'card-index-dividers', section: 'My club' },
      { href: '/finance', label: 'Finance', icon: 'banknote-with-pound-sign', for: ['player', 'parent'], adult: true, section: 'My club' },
      { href: '/volunteer', label: 'Volunteering', icon: 'person-raising-both-hands-in-celebration', section: 'My club' },
      { href: '/club-alumni', label: 'Alumni', icon: 'graduation-cap', section: 'My club' },
      { href: '/transfer-window', label: 'Transfer Window', icon: 'anticlockwise-downwards-and-upwards-open-circle-arrows', for: PLAYING, adult: true, section: 'People' },
      { href: '/leaderboard', label: 'Leaderboard', icon: 'sports-medal', section: 'People' },
      { href: '/auction', label: 'The Auction', icon: 'hammer', section: 'Together' },
      { href: '/curse-the-pitch', label: 'Curse the Pitch', icon: 'cyclone', section: 'Together' },
      { href: '/hall-of-infamy', label: 'Hall of Infamy', icon: 'face-palm', section: 'Together' },
    ],
  },
  {
    key: 'wellness',
    label: 'Wellness',
    icon: 'orange-heart',
    tint: '#F472B6',
    links: [
      { href: '/wellness', adultFeature: true, label: 'Overview', icon: 'heart', for: ['player'] },
      { href: '/wellness/skills', adultFeature: true, label: 'Mental Skills', icon: 'brain', for: ['player'] },
      { href: '/wellness/routine', adultFeature: true, label: 'My Routine', icon: 'repeat', for: ['player'] },
      { href: '/wellness/recovery', adultFeature: true, label: 'Recovery and workload', icon: 'moon', for: ['player'] },
      { href: '/wellness/fitness', adultFeature: true, label: 'Fitness', icon: 'dumbbell', for: ['player'] },
      { href: '/wellness/support', adultFeature: true, label: 'Support', icon: 'support', for: ['player'] },
    ],
  },
  {
    key: 'academy',
    label: 'Academy',
    icon: 'books',
    tint: '#2DD4BF',
    links: [
      { href: '/academy/plan', label: 'Practice Plan', icon: 'spiral-calendar-pad' },
      { href: '/companion', adultFeature: true, label: 'Coach AI', icon: 'brain', hint: 'Ask anything about your game' },
      { href: '/games', label: 'Games', icon: 'game-die' },
      { href: '/qualifications', label: 'Qualifications', icon: 'military-medal', for: ['player', 'coach', 'volunteer'] },
    ],
  },
  {
    key: 'scores',
    label: 'Rewards',
    icon: 'white-medium-star',
    tint: '#C6FF1A',
    links: [
      { href: '/play', label: 'Earn Scores', icon: 'money-bag' },
      { href: '/marketplace', label: 'Marketplace', icon: 'shopping-bags' },
      { href: '/kit-discounts', label: 'Kit Discounts', icon: 'billed-cap' },
      { href: '/scratch-cards', label: 'Scratch Cards', icon: 'admission-tickets', adult: true },
      { href: '/raffle', label: 'Raffle', icon: 'ticket', adult: true },
      { href: '/fee-offset', label: 'Fee Offset', icon: 'label', for: ['player', 'parent'], adult: true },
      { href: '/travel', label: 'Travel', icon: 'world-map', adult: true },
      { href: '/sponsor-a-kid', label: 'Sponsor a Kid', icon: 'heart-with-ribbon', adult: true },
      { href: '/community-pot', label: 'Community Pot', icon: 'coin', adult: true },
      { href: '/charity', label: 'Charity', icon: 'palms-up-together', adult: true },
    ],
  },
  {
    // The club's own tools, for the club admin only. Kept apart from the player menu above.
    key: 'club',
    label: 'Club',
    icon: 'shield',
    tint: '#F87171',
    adminOnly: true,
    links: [
      { href: '/admin/club', label: 'Club home', icon: 'shield' },
      { href: '/admin/club/availability', label: 'Fixtures', icon: 'stadium' },
      { href: '/admin/club/members', label: 'Members', icon: 'busts-in-silhouette' },
      { href: '/admin/club/finance', label: 'Finance', icon: 'banknote-with-pound-sign' },
      { href: '/admin/club/safeguarding', label: 'Safeguarding', icon: 'safety-pin' },
      { href: '/admin/club/noticeboard', label: 'Noticeboard', icon: 'pushpin', section: 'More' },
      { href: '/admin/club/coaches', label: 'Coaches', icon: 'graduation-cap', section: 'More' },
      { href: '/admin/club/join', label: 'Join & invites', icon: 'link-symbol', section: 'More' },
      { href: '/admin/club/scores-rules', label: 'Scores rules', icon: 'white-medium-star', section: 'More' },
      { href: '/admin/club/scratch-cards', label: 'Scratch cards', icon: 'admission-tickets', section: 'More' },
      { href: '/admin-query', label: 'Club Intelligence', icon: 'robot-face', section: 'More' },
      { href: '/admin/club/scout-mode', label: 'Scout Mode', icon: 'left-pointing-magnifying-glass', section: 'More' },
      { href: '/admin/club/form-guide', label: 'Form Guide', icon: 'chart-with-downwards-trend', section: 'More' },
      { href: '/admin/club/gut-feeling', label: 'Gut Feeling results', icon: 'ballot-box-with-ballot', section: 'More' },
    ],
  },
];

// Volunteering is parked for now: its pages still exist, but nothing links to them. Set
// NEXT_PUBLIC_VOLUNTEERS_ENABLED=true to bring the links back.
export const VOLUNTEERS_ENABLED = process.env.NEXT_PUBLIC_VOLUNTEERS_ENABLED === 'true';
// Paid scratch cards and raffles stay off until a Gambling Act review and age verification.
// TODO: Gambling Act review and age verification before either flag is turned on.
export const PAID_SCRATCH_CARDS_ENABLED = process.env.NEXT_PUBLIC_PAID_SCRATCH_CARDS_ENABLED === 'true';
export const RAFFLES_ENABLED = process.env.NEXT_PUBLIC_RAFFLES_ENABLED === 'true';
const PARKED = [
  ...(VOLUNTEERS_ENABLED ? [] : ['/volunteer']),
  ...(RAFFLES_ENABLED ? [] : ['/raffle']),
];

/**
 * Whether a page is left out of the menu and the role pages. Parked features (volunteering, raffles), the groups
 * behind a launch flag (Fixtures, club payments) and, unless EXTRA_TABS_ENABLED, anything outside the launch set
 * (src/lib/flags.ts). The route itself is not deleted.
 */
export function isParked(href: string): boolean {
  if (PARKED.includes(href)) return true;
  if (!fixturesEnabled() && FIXTURE_HREFS.includes(href)) return true;
  if (!clubPaymentsEnabled() && PAYMENT_HREFS.includes(href)) return true;
  return !extraTabsEnabled() && !LAUNCH_HREFS.includes(href);
}

/**
 * Whether a direct address belongs to a parked page, so a typed or bookmarked link does not open one that is hidden
 * from the menu. Matches the page and anything below it. The proxy sends these to Home.
 */
export function isParkedPath(pathname: string): boolean {
  return NAV_GROUPS.some((g) => g.links.some((l) => isParked(l.href) && (pathname === l.href || pathname.startsWith(`${l.href}/`))));
}

export const SCHOOL_LINK: NavLink = { href: '/school', label: 'School', icon: 'school', section: 'My club' };

const ROLES: Role[] = ['player', 'coach', 'parent', 'volunteer'];

/**
 * Works out the audience from what is stored. Someone with no role on record is treated as a
 * player, so nobody is left with an empty menu. A club coach or volunteer counts as one even if
 * they never ticked it at sign-up.
 */
export function buildAudience(input: { userRoles: string[]; memberRoles: string[]; junior: boolean; admin: boolean; featuresBlocked?: boolean }): Audience {
  const found = new Set<Role>();
  for (const r of [...input.userRoles, ...input.memberRoles]) {
    if ((ROLES as string[]).includes(r)) found.add(r as Role);
  }
  if (input.junior) found.add('player');
  // Nobody gets an empty menu, except a club admin: they run the club, and are a player only if
  // they hold the Player role as well.
  const defaulted = found.size === 0 && !input.admin;
  if (defaulted) found.add('player');
  return { roles: ROLES.filter((r) => found.has(r)), junior: input.junior, admin: input.admin, ...(input.featuresBlocked ? { featuresBlocked: true } : {}), ...(defaulted ? { defaulted: true } : {}) };
}

/**
 * The same person once they are known to be a club admin by another route (the clubs table).
 * If their roles were only the default player, that default is dropped: a club admin is a player
 * only when they hold the Player role.
 */
export function asAdmin(audience: Audience): Audience {
  if (audience.admin && !audience.defaulted) return audience;
  return { ...audience, admin: true, roles: audience.defaulted ? [] : audience.roles, defaulted: false };
}

/** SHIFTUP staff see both sides, so they can look after everyone. */
export function asStaff(audience: Audience): Audience {
  return { ...audience, admin: true, defaulted: false, roles: ROLES };
}

/** Whether the player side (Match Day, Analysis, Community, Wellness, Academy, Rewards) is theirs. */
export function playsCricket(audience: Audience): boolean {
  return audience.roles.length > 0;
}

/**
 * Feed and Net Challenges stay on the Community tab for adults even while the network is closed.
 * Those two open a coming-soon page until COMMUNITY_ENABLED is turned on. Juniors do not see them.
 */
export const LAUNCH_COMMUNITY_LINKS: NavLink[] = [
  { href: '/community/feed', label: 'Feed', icon: 'speech-balloon', adult: true },
  { href: '/community/challenges', label: 'Net Challenges', icon: 'direct-hit', adult: true },
  // Live for a parent whether or not the network is open: consents, details and safeguarding.
  { href: '/parent/juniors', label: 'My Juniors', icon: 'family', for: ['parent'] },
];

/**
 * The links across clubs: the feed, Partnerships (My Partnerships and Find a Partner), nets and games and your own
 * Player Card. They are not in NAV_GROUPS. menuFor adds them only while the Community is open
 * (COMMUNITY_ENABLED). Feed is listed again here so a full network menu still has it; menuFor
 * keeps the launch copy of that same address so it is not shown twice.
 */
export const NETWORK_LINKS: NavLink[] = [
  { href: '/community/feed', label: 'Feed', icon: 'speech-balloon', for: PLAYING, section: 'People' },
  { href: '/community/partnerships', label: 'Partnerships', icon: 'handshake', for: PLAYING, section: 'People' },
  { href: '/community/partnerships?view=find&want=coach&role=coach', label: 'Find a Coach', icon: 'graduation-cap', for: ['player'], adult: true, section: 'People' },
  { href: '/community/shortages', label: 'Looking for players', icon: 'cheering-megaphone', for: PLAYING, adult: true, section: 'People' },
  { href: '/community/profile', label: 'My Player Card', icon: 'clipboard', for: PLAYING, section: 'People' },
  { href: '/community/near', label: 'Nets and Games', icon: 'cricket-bat-and-ball', for: PLAYING, section: 'Near you' },
  { href: '/community/clubs', label: 'Club Pages', icon: 'stadium', section: 'Near you' },
  { href: '/community/notifications', label: 'Notifications and Messages', icon: 'bell', for: ['player', 'coach', 'parent'], section: 'Inbox' },
  { href: '/parent/community', label: 'Parent approvals', icon: 'white-heavy-check-mark', for: ['parent'], section: 'Inbox' },
];

/** Clubhouse and the Points Table. Shown on Community only while the Club tab flag is on. */
export const CLUB_HOME_LINKS: NavLink[] = [
  { href: '/clubhouse', label: 'Clubhouse', icon: 'stadium', adult: true, section: 'Your club' },
  { href: '/points', label: 'Points Table', icon: 'trophy', adult: true, section: 'Your club' },
];

const COMMUNITY_MENU_PATHS = new Set(
  [...LAUNCH_COMMUNITY_LINKS, ...NETWORK_LINKS, ...CLUB_HOME_LINKS].map((l) => l.href.split('?')[0]),
);

/** Community entries are gated by the community flag (and, for club home, the club tab), not by extra tabs. */
function shownInMenu(href: string): boolean {
  if (COMMUNITY_MENU_PATHS.has(href.split('?')[0])) return true;
  return !isParked(href);
}

/** True when Wellness and Coach AI must not be offered. The server refuses them regardless; this only stops showing links that lead to a refusal. */
export function adultFeaturesBlocked(audience: Pick<Audience, 'junior' | 'featuresBlocked'>): boolean {
  return audience.junior || audience.featuresBlocked === true;
}

export function canSee(link: NavLink, audience: Audience): boolean {
  // The player side belongs to people who hold a player-side role, club admins included
  if (!playsCricket(audience)) return false;
  if (link.adult && audience.junior) return false;
  if (link.adultFeature && adultFeaturesBlocked(audience)) return false;
  return !link.for || link.for.some((r) => audience.roles.includes(r));
}

/** The groups this person sees, each with only their links. Empty groups are dropped. */
export function menuFor(audience: Audience, options: { showSchool?: boolean; community?: boolean } = {}): NavGroup[] {
  return NAV_GROUPS
    .filter((g) => !g.adminOnly || audience.admin)
    .map((g) => {
      let links = g.links;
      if (g.key === 'community') {
        // Adults always get Feed and Net Challenges. My Juniors stays for a parent. The rest waits for the flag.
        const network = options.community ? NETWORK_LINKS.filter((l) => l.href !== '/community/feed') : [];
        const club = clubTabEnabled() ? CLUB_HOME_LINKS : [];
        links = [...LAUNCH_COMMUNITY_LINKS, ...network, ...club, ...links];
      }
      if (g.key === 'community' && options.showSchool) {
        // School sits at the end of its own section, not at the end of the group
        const after = links.map((l) => l.section).lastIndexOf(SCHOOL_LINK.section) + 1;
        links = [...links.slice(0, after), SCHOOL_LINK, ...links.slice(after)];
      }
      // The club group is the admin's own; every other group is the player side
      return { ...g, links: links.filter((l) => shownInMenu(l.href) && (g.adminOnly ? audience.admin : canSee(l, audience))) };
    })
    .filter((g) => g.links.length > 0);
}

const ROLE_LABEL: Record<Role, string> = { player: 'Player', coach: 'Coach', parent: 'Parent', volunteer: 'Volunteer' };

/** A short line saying who the menu is set up for, e.g. "Player · Coach". */
export function audienceLabel(audience: Audience): string {
  const roles = audience.roles.map((r) => ROLE_LABEL[r]);
  if (audience.admin) return ['Club admin', ...roles].join(' · ');
  if (audience.junior) return 'Junior player';
  return roles.join(' · ');
}
