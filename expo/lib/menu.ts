// The app's menu: every screen, the group it sits in, and who it is for. Mirrors the website's
// menu (src/lib/nav/menu.ts) with the screens the app has. The groups follow the four pillars
// (Technique, Community, Wellness, Academy), with Rewards alongside. Hiding a row is for tidiness only:
// each screen and the server still check for themselves what the person may do.

import type { UserRole } from './roles';
import { COACH_CHAT_ENABLED, VOLUNTEERS_ENABLED } from '../constants/features';

export type MenuLink = {
  key: string;
  label: string;
  detail: string;
  icon: string;
  /** A route in the app. */
  route: string;
  /** Shown only to people holding one of these roles. Left out = everyone. */
  for?: UserRole[];
  /** Only for the roles in `for`: a club admin does not see it just by being an admin. */
  strict?: boolean;
  /** Hidden from junior accounts. */
  adult?: boolean;
  /** Needs a feature switch (see constants/features). */
  needs?: 'store' | 'deals' | 'cards';
  /** Kept off the main grid and opened from More. */
  shelf?: 'more';
};

export type MenuGroup = { key: string; label: string; icon: string; tint: string; links: MenuLink[] };

const PLAYING: UserRole[] = ['player', 'coach'];

export const MENU: MenuGroup[] = [
  {
    key: 'technique',
    label: 'The Nets',
    icon: 'direct-hit',
    tint: '#FBBF24',
    links: [
      { key: 'analyse', label: 'Analyse', detail: 'Technique and Net Lab', icon: 'movie-camera', route: '/analyse', for: PLAYING },
      { key: 'coaching', label: 'Coaching', detail: 'Find and book a coach', icon: 'adult-school', route: '/coaching', for: ['player', 'coach', 'parent'] },
      { key: 'development', label: 'Development', detail: 'Where your marks are heading', icon: 'chart-with-upwards-trend', route: '/development', for: ['player'], strict: true },
      { key: 'report', label: 'Player Report', detail: 'From your last 10 matches', icon: 'bar-chart', route: '/player-report', for: PLAYING },
      { key: 'form', label: 'Form Guide', detail: "Your players' technique progress", icon: 'chart-with-upwards-trend', route: '/player-progress', for: ['coach'], strict: true },
      { key: 'progress', label: 'My Progress', detail: 'Your technique over time', icon: 'bar-chart', route: '/my-progress', for: ['player'], strict: true },
      { key: 'clear-fix', label: 'Latest fix', detail: 'Before and after, one fix at a time', icon: 'flag', route: '/clear-fix', for: ['player'], strict: true },
    ],
  },
  {
    key: 'community',
    label: 'Pavilion',
    icon: 'handshake',
    tint: '#60A5FA',
    links: [
      { key: 'club', label: 'Clubhouse', detail: 'Your club, members and invites', icon: 'stadium', route: '/(tabs)/club' },
      { key: 'shifts', label: 'Volunteer shifts', detail: 'Sign up to help out', icon: 'person-raising-both-hands-in-celebration', route: '/(tabs)/shifts' },
      { key: 'coaches', label: 'Coaches', detail: 'Find and book a coach', icon: 'adult-school', route: '/(tabs)/coaches', for: ['player', 'coach', 'parent', 'club_admin'] },
      { key: 'children', label: 'My Juniors', detail: 'Your children: consents, details and safeguarding', icon: 'family', route: '/safeguarding', for: ['parent'], strict: true },
      { key: 'add-child', label: 'Add a Junior', detail: 'Link your child to their club', icon: 'heavy-plus-sign', route: '/register-child', for: ['parent'], strict: true },
    ],
  },
  {
    key: 'wellness',
    label: 'Warm-Up',
    icon: 'orange-heart',
    tint: '#F472B6',
    links: [
      { key: 'soul', label: 'My Sporting Soul', detail: 'What kind of cricketer are you?', icon: 'sparkles', route: '/sporting-soul', for: PLAYING },
    ],
  },
  {
    key: 'academy',
    label: 'Academy',
    icon: 'books',
    tint: '#2DD4BF',
    links: [
      { key: 'academy', label: 'Coaching Manual', detail: 'Two-minute lessons and a practice plan', icon: 'graduation-cap', route: '/academy', for: PLAYING },
      { key: 'games', label: 'Match Play', detail: "Games: Umpire's Call, Who Am I?, Season Manager and more", icon: 'joystick', route: '/games' },
      { key: 'coach-ai', label: 'Coach AI', detail: 'Ask anything about your game', icon: 'brain', route: '/companion' },
      { key: 'ask-coach', label: 'Ask my coach', detail: 'Message your own coach', icon: 'speech-balloon', route: '/ask-coach', for: ['player'], strict: true, adult: true },
    ],
  },
  {
    key: 'scores',
    label: 'Bonus Points',
    icon: 'white-medium-star',
    tint: '#C6FF1A',
    links: [
      { key: 'rewards', label: 'Run Chase', detail: 'Earn Scores: daily, weekly and monthly goals', icon: 'wrapped-present', route: '/rewards' },
      { key: 'badges', label: 'Honours Board', detail: 'Badges you have earned, to share', icon: 'sports-medal', route: '/badges' },
      { key: 'cards', label: 'Scratch cards', detail: 'Free cards you have earned', icon: 'admission-tickets', route: '/scratch-cards', adult: true, needs: 'cards' },
      { key: 'wallet', label: 'Scorebook', detail: 'Your wallet: your Scores and what you earned them for', icon: 'purse', route: '/wallet' },
      { key: 'market', label: 'Marketplace', detail: 'Swap Scores for rewards', icon: 'shopping-bags', route: '/marketplace' },
      { key: 'deals', label: 'Deals and discounts', detail: 'Earn Scores when you shop', icon: 'label', route: '/deals', adult: true, needs: 'deals' },
      { key: 'store', label: 'Store', detail: 'Cards and extras', icon: 'cricket-bat-and-ball', route: '/store', adult: true, needs: 'store' },
    ],
  },
];

// Parked with volunteering (constants/features.ts)
const PARKED = ['shifts'];

export type Viewer = { roles: UserRole[]; junior: boolean; switches: { store: boolean; deals: boolean; cards: boolean } };

export function canSee(link: MenuLink, viewer: Viewer): boolean {
  if (!VOLUNTEERS_ENABLED && PARKED.includes(link.key)) return false;
  if (link.needs && !viewer.switches[link.needs]) return false;
  // Chatting with your own coach stays behind its switch
  if (link.key === 'ask-coach' && !COACH_CHAT_ENABLED) return false;
  if (link.adult && viewer.junior) return false;
  // The player side is for people who hold a player-side role. A club admin who is not also a
  // player has the Club tab and nothing of the player side.
  const playing = viewer.roles.filter((r) => r !== 'club_admin');
  if (viewer.roles.length > 0 && playing.length === 0) return false;
  // Someone with no approved role yet is treated as a player, so nobody gets an empty menu
  const roles = playing.length > 0 ? playing : (['player'] as UserRole[]);
  return !link.for || link.for.some((r) => roles.includes(r));
}

/** Whether the player side (the four pillars and Bonus Points) is theirs. */
export function playsCricket(roles: UserRole[]): boolean {
  return roles.length === 0 || roles.some((r) => r !== 'club_admin');
}

/** The groups this person sees, each with only their rows. Empty groups are dropped. */
export function menuFor(viewer: Viewer): MenuGroup[] {
  return MENU.map((g) => ({ ...g, links: g.links.filter((l) => canSee(l, viewer)) })).filter((g) => g.links.length > 0);
}
