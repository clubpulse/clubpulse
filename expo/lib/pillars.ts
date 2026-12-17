// The four pillars, as the app's footer shows them: Technique, Community, Wellness and Academy.
// Each has its own colours and the same layout as every other page: four tiles, one large tile
// beneath them, then smaller tiles. Mirrors the
// website's pillars (src/lib/nav/pillars.ts). Who sees a tile follows the menu's rules.

import { MENU, canSee, type MenuLink, type Viewer } from './menu';
import { CLUB_TAB_ENABLED, TAB_EXTRAS_ENABLED } from '../constants/features';

/** Read at call time so a test can switch the flag. A release build still inlines the env value. */
function communityAppOpen(): boolean {
  return process.env.EXPO_PUBLIC_COMMUNITY_ENABLED === 'true';
}

/** Adults see these two even while the network is closed. They open a coming-soon screen until the flag is on. */
const LAUNCH_COMMUNITY: MenuLink[] = [
  { key: 'feed', label: 'Feed', detail: 'Before and after posts from training.', icon: 'chatbubbles', route: '/community/feed', adult: true },
  { key: 'challenges', label: 'Net Challenges', detail: 'This week\'s net challenges, for senior players.', icon: 'flag', route: '/net-challenges', adult: true },
];

export type PillarKey = 'technique' | 'community' | 'wellness' | 'academy';

export type Pillar = {
  key: PillarKey;
  /** The tab screen's file name in app/(tabs) */
  tab: string;
  title: string;
  emoji: string;
  /** Ionicons name for the footer */
  icon: 'analytics' | 'people' | 'heart' | 'school';
  from: string;
  to: string;
  tagline: string;
  /** The one large tile: the thing this pillar is for */
  big: string;
  /** Up to four tiles shown above it, most useful first */
  top: string[];
  /** Tiles the menu does not list */
  extra: MenuLink[];
  /** Parts that are planned and not built yet, named plainly. Shown as "On the way". Same lists as the website (src/lib/nav/pillars.ts). */
  soon: string[];
};

const PLAYING: MenuLink['for'] = ['player', 'coach'];
/** Tiles that are about running a club. Hidden until the Club tab is switched on. */
const CLUB_TILES = ['club', 'league'];

export const PILLARS: Pillar[] = [
  {
    key: 'technique', tab: 'technique', title: 'Analysis', emoji: 'direct-hit', icon: 'analytics', from: '#FBBF24', to: '#FDE68A',
    tagline: 'Film your batting or bowling and see exactly what to work on.',
    big: 'analyse',
    top: ['coaching', 'development', 'report', 'progress', 'form', 'clear-fix'],
    extra: [
      { key: 'highlights', label: 'Highlights', detail: 'The best clips from a session', icon: 'clapper-board', route: '/web?path=%2Fhighlights&title=Highlights', for: PLAYING, shelf: 'more' },
      { key: 'log-game', label: 'Log Game', detail: 'Record how a game went', icon: 'clipboard', route: '/web?path=%2Flog-performance&title=Log%20Game', for: ['player'], strict: true, shelf: 'more' },
      { key: 'mentor', label: 'Mentor Match', detail: 'Find a mentor', icon: 'handshake', route: '/web?path=%2Fmentor-match&title=Mentor%20Match', for: PLAYING, shelf: 'more' },
      { key: 'opposition', label: 'Opposition Intel', detail: 'A short briefing before you play', icon: 'sleuth-or-spy', route: '/web?path=%2Fopposition-intel&title=Opposition%20Intel', for: PLAYING, shelf: 'more' },
      { key: 'cv', label: 'My Cricket CV', detail: 'Your playing record', icon: 'page-facing-up', route: '/web?path=%2Fcricket-cv&title=My%20Cricket%20CV', for: PLAYING, shelf: 'more' },
    ],
    soon: ['Front-on ball tracking', 'Your own arm baseline for the bowling check'],
  },
  {
    key: 'community', tab: 'community', title: 'Community', emoji: 'handshake', icon: 'people', from: '#60A5FA', to: '#93C5FD',
    tagline: 'Cricket people you train and play with.',
    big: 'club',
    top: ['children'],
    extra: [
      { key: 'league', label: 'Points Table', detail: 'Scores at your club. Adults only.', icon: 'trophy', route: '/community/points' },
    ],
    soon: ['The wider network (feed, connections, nets and games near you) is built and opens once final safety checks are complete', 'Club against club leaderboards'],
  },
  {
    key: 'wellness', tab: 'wellness', title: 'Wellness', emoji: 'orange-heart', icon: 'heart', from: '#F472B6', to: '#F9A8D4',
    tagline: 'Your mindset, getting ready and being mentally prepared to play.',
    big: 'training',
    top: ['mindfulness', 'meditation', 'mindset', 'support'],
    extra: [
      { key: 'training', label: 'Mind Nets', detail: 'Psychological training: six weeks, one skill a week', icon: 'direct-hit', route: '/warmup/training' },
      { key: 'routine', label: 'My Routine', detail: 'Build what you do before every ball', icon: 'clockwise-rightwards-and-leftwards-open-circle-arrows', route: '/warmup/routine' },
      { key: 'matchday', label: 'Before you play', detail: 'The night before to walking out', icon: 'cricket-bat-and-ball', route: '/warmup/matchday' },
      { key: 'mindfulness', label: 'Watch the Ball', detail: 'Mindfulness: stay in the moment', icon: 'eye', route: '/warmup/mindfulness' },
      { key: 'meditation', label: 'Still Head', detail: 'Meditation: guided and timed', icon: 'person-in-lotus-position', route: '/warmup/meditation' },
      { key: 'mindset', label: 'Between the Ears', detail: 'Mindset: nerves, confidence, pressure', icon: 'brain', route: '/warmup/mindset' },
      { key: 'awareness', label: 'Reading the Game', detail: 'Game awareness: what the situation needs', icon: 'compass', route: '/warmup/awareness' },
      { key: 'tips', label: 'Team Talk', detail: 'Quick tips for batters, bowlers and fielders', icon: 'speech-balloon', route: '/warmup/tips' },
      { key: 'support', label: 'Talk to Someone', detail: 'Where to turn when things are hard', icon: 'handshake', route: '/warmup/support' },
      { key: 'readiness', label: 'Readiness', detail: 'Check in before you play and see your four weeks', icon: 'chart-with-upwards-trend', route: '/warmup/readiness', for: PLAYING },
      { key: 'recovery', label: 'Recovery Log', detail: 'How your body feels after playing. Private', icon: 'adhesive-bandage', route: '/warmup/recovery', for: PLAYING },
      { key: 'check-in', label: 'The Toss', detail: 'Your daily check-in: keep your streak going', icon: 'fire', route: '/rewards' },
    ],
    soon: ['Support for a bad run of form'],
  },
  {
    key: 'academy', tab: 'learn', title: 'Academy', emoji: 'books', icon: 'school', from: '#2DD4BF', to: '#5EEAD4',
    tagline: 'Learn the game: its Laws, its tactics and its skills.',
    big: 'academy',
    top: ['games', 'plan', 'coach-ai', 'ask-coach'],
    extra: [
      { key: 'plan', label: 'Net Plan', detail: 'Your practice plan for this week', icon: 'spiral-calendar-pad', route: '/academy-plan', for: PLAYING },
      { key: 'umpire', label: "Umpire's Call", detail: 'Five decisions a day', icon: 'white-up-pointing-index', route: '/knowledge/umpire' },
      { key: 'whoami', label: 'Who Am I?', detail: 'Name the cricketer', icon: 'sleuth-or-spy', route: '/knowledge/whoami' },
      { key: 'scorecard', label: 'Scorecard Detective', detail: 'Find the missing number', icon: 'input-symbol-for-numbers', route: '/knowledge/scorecard' },
      { key: 'manager', label: 'Season Manager', detail: 'Pick your eleven', icon: 'clipboard', route: '/season-manager' },
      { key: 'auction', label: 'Auction Room', detail: 'Build a squad of 15', icon: 'hammer', route: '/auction-room' },
    ],
    soon: ['Courses written by your own club\u2019s coaches'],
  },
];

// With the Community switched on, its page leads with the social side: Feed, Net Challenges,
// Partnerships (My Partnerships and Find a Partner) and My Player Card (the profile and Cricket CV).
const SOCIAL: MenuLink[] = [
  { key: 'feed', label: 'Feed', detail: 'Before and after posts from training.', icon: 'chatbubbles', route: '/community/feed', adult: true },
  { key: 'challenges', label: 'Net Challenges', detail: 'This week\'s net challenges, for senior players.', icon: 'flag', route: '/net-challenges', adult: true },
  { key: 'nearby', label: 'Partnerships', detail: 'Your Partners, and people to meet', icon: 'handshake', route: '/community/partnerships' },
  { key: 'find-coach', label: 'Find a Coach', detail: 'Coaches near you', icon: 'graduation-cap', route: '/community/find-coach', for: ['player'], adult: true },
  { key: 'shortages', label: 'Looking for players', detail: 'Clubs that need players for a game', icon: 'cheering-megaphone', route: '/community/shortages', adult: true },
  { key: 'cv', label: 'My Player Card', detail: 'Your profile, Career Innings and Cricket CV', icon: 'clipboard', route: '/community/profile' },
  { key: 'sessions', label: 'Nets and Games', detail: 'Nets sessions and pick-up games near you', icon: 'cricket-bat-and-ball', route: '/community/sessions' },
  { key: 'clubs-nearby', label: 'Club Pages', detail: 'Find, follow and visit clubs near you', icon: 'stadium', route: '/community/clubs-nearby' },
  { key: 'notifications', label: 'Notifications and Messages', detail: 'Requests, replies and conversations', icon: 'bell', route: '/community/notifications' },
  // Only for a parent: yes or no to their child's connection with another young person
  { key: 'approvals', label: 'Parent approvals', detail: 'Yes or no to a new connection for your child', icon: 'white-heavy-check-mark', route: '/community/approvals', for: ['parent'], strict: true },
];

export type CommunityGroup = { title: string | null; links: MenuLink[] };

/** Community home, in a few short groups. The same names as the website. */
export function communityHome(viewer: Viewer): CommunityGroup[] {
  const see = (l: MenuLink) => canSee(l, viewer);
  const menu = MENU.find((g) => g.key === 'community');
  const children = (menu?.links ?? []).filter((l) => l.key === 'children' && see(l));
  const start = [...LAUNCH_COMMUNITY.filter(see), ...children];
  const groups: CommunityGroup[] = [];
  if (start.length) groups.push({ title: null, links: start });
  if (communityAppOpen()) {
    const pick = (keys: string[]) => keys.map((k) => SOCIAL.find((l) => l.key === k)).filter((l): l is MenuLink => !!l && see(l));
    const people = pick(['nearby', 'find-coach', 'shortages', 'cv']);
    const near = pick(['sessions', 'clubs-nearby']);
    const inbox = pick(['notifications', 'approvals']);
    if (people.length) groups.push({ title: 'People', links: people });
    if (near.length) groups.push({ title: 'Near you', links: near });
    if (inbox.length) groups.push({ title: 'Inbox', links: inbox });
  }
  if (CLUB_TAB_ENABLED) {
    const club = (menu?.links ?? []).find((l) => l.key === 'club');
    const points = PILLARS.find((p) => p.key === 'community')?.extra.find((l) => l.key === 'league');
    const yours = [club, points].filter((l): l is MenuLink => !!l && see(l));
    if (yours.length) groups.push({ title: 'Your club', links: yours });
  }
  return groups;
}

export const pillarByKey = (key: PillarKey): Pillar => {
  const pillar = PILLARS.find((p) => p.key === key)!;
  if (key !== 'community' || !communityAppOpen()) return pillar;
  return { ...pillar, tagline: 'Meet cricket people, share your game and build your network.', big: 'feed', top: ['challenges', 'nearby', 'cv', 'club'], extra: [...SOCIAL, ...pillar.extra], soon: pillar.soon.filter((x) => !x.startsWith('The wider network')) };
};
/** A pillar's tiles for this person: up to four on top, the large one, then the rest. */
export function pillarTiles(key: PillarKey, viewer: Viewer): { top: MenuLink[]; big: MenuLink | null; rest: MenuLink[]; more: MenuLink[] } {
  const pillar = pillarByKey(key);
  const group = MENU.find((g) => g.key === key);
  // Club tiles (Clubhouse, Points Table) are parked with the Club tab
  const all = [...(group?.links ?? []), ...pillar.extra].filter((l) => canSee(l, viewer) && (CLUB_TAB_ENABLED || !CLUB_TILES.includes(l.key)));
  // Flag off: Feed and Net Challenges only (plus My Juniors for a parent). No club tile, no extras.
  if (key === 'community' && !communityAppOpen()) {
    const launch = LAUNCH_COMMUNITY.filter((l) => canSee(l, viewer));
    const children = all.filter((l) => l.key === 'children');
    const big = launch.find((l) => l.key === 'feed') ?? null;
    const top = [...launch.filter((l) => l.key !== 'feed'), ...children].slice(0, 4);
    return { top, big, rest: [], more: [] };
  }
  // "More" stays off the main grid on every pillar, and is not gated by the extras flag.
  const pool = all.filter((l) => l.shelf !== 'more');
  const more = all.filter((l) => l.shelf === 'more');
  const big = pool.find((l) => l.key === pillar.big) ?? null;
  const cap = key === 'technique' ? 6 : 4;
  const top = pillar.top.map((k) => pool.find((l) => l.key === k)).filter((l): l is MenuLink => !!l).slice(0, cap);
  const used = new Set([big?.key, ...top.map((l) => l.key)]);
  // Community network tiles are the pillar itself, so they show when the network is on.
  // Other pillars keep Extras behind their own flag. Analysis keeps its quieter tools in More.
  // Clubhouse and Points Table stay with the Club tab.
  if (key === 'community' && communityAppOpen()) {
    const restKeys = ['find-coach', 'shortages', 'sessions', 'clubs-nearby', 'notifications', 'approvals', 'children'];
    if (CLUB_TAB_ENABLED) restKeys.push('club', 'league');
    const rest = restKeys.map((k) => all.find((l) => l.key === k)).filter((l): l is MenuLink => !!l && !used.has(l.key));
    return { top, big, rest, more: [] };
  }
  return { top, big, rest: TAB_EXTRAS_ENABLED ? pool.filter((l) => !used.has(l.key)) : [], more };
}
