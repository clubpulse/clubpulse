// Where the public header and footer point (v6 site map).
export const FOR_CLUBS_HREF = '/pricing?tab=clubs';
export const FOR_PLAYERS_HREF = '/roles/players';
export const HERO_REPLAY_EVENT = 'shiftup:replay-hero';

export const PILLAR_LINKS = [
  { key: 'analysis', href: '/pillars/analysis', label: 'Analysis', note: 'One clip. One clear fix.' },
  { key: 'academy', href: '/pillars/academy', label: 'Academy', note: 'Never stop learning.' },
  { key: 'wellness', href: '/pillars/wellness', label: 'Wellness', note: 'Performance starts within.' },
  { key: 'community', href: '/pillars/community', label: 'Community', note: 'Better together.' },
] as const;

export const ROLE_LINKS = [
  { key: 'players', href: '/roles/players', label: 'Players', note: 'Your daily training companion.' },
  { key: 'coaches', href: '/roles/coaches', label: 'Coaches', note: 'Coach the fix, not the spreadsheet.' },
  { key: 'parents', href: '/roles/parents', label: 'Parents', note: 'Peace of mind, by default.' },
] as const;

export const TOP_LINKS = [
  { href: '/scores', label: 'Scores' },
  { href: '/safeguarding', label: 'Safeguarding' },
  { href: '/pricing', label: 'Pricing' },
  { href: '/faq', label: 'FAQ' },
] as const;
