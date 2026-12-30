// Pure. The v6 tab bar for each role and the sub-tabs inside each tab. One definition, used by the web
// tab bar, the section tabs under it, and mirrored by expo/lib/hubs.ts (a test keeps the two in step).
//
// Rules kept here so they cannot drift:
// - Wellness is shown to a junior tab bar; what a junior can do inside it is decided on the server by
//   src/lib/wellness/eligibility.ts (parental consent and age), never by this list. Hiding a tab is not access control.
// - Community is not shown on a junior's own tabs (the senior Community stays closed to juniors).
// - A parent has no direct adult-to-child messaging anywhere.

export type HubRole = 'player' | 'coach' | 'parent' | 'admin';

export type Segment = {
  key: string;
  label: string;
  /** Website path. May carry a query, which then has to match for the segment to count as active. */
  web: string;
  /** Extra path prefixes that still belong to this segment. */
  owns?: string[];
};

export type HubTab = {
  key: string;
  label: string;
  icon: string;
  color: string;
  /** Where the tab itself goes. */
  web: string;
  segments: Segment[];
  /** Path prefixes that belong to this tab even when no segment lists them. */
  owns?: string[];
  /** Never shown to an under-18 account. Navigation only: routes and APIs enforce their own rules on the server. */
  hideForJunior?: boolean;
};

const seg = (key: string, label: string, web: string, owns?: string[]): Segment => ({ key, label, web, owns });

const PLAYER: HubTab[] = [
  { key: 'home', label: 'Home', icon: 'house-building', color: '#60A5FA', web: '/dashboard', segments: [seg('today', 'Today', '/dashboard'), seg('progress', 'Progress', '/development', ['/player-report']), seg('schedule', 'Schedule', '/small-group', ['/availability', '/match-day'])] },
  { key: 'analysis', label: 'Analysis', icon: 'direct-hit', color: '#FBBF24', web: '/technique', owns: ['/small-group'],
    segments: [seg('clip', 'Clip', '/analyse', ['/analyse/replay']), seg('net-lab', 'Net Lab', '/analyse?tab=netlab'), seg('history', 'History', '/coaching-history', ['/highlights'])] },
  { key: 'community', label: 'Community', icon: 'handshake', color: '#60A5FA', web: '/community', hideForJunior: true,
    segments: [seg('feed', 'Feed', '/community/feed', ['/community/challenges']), seg('play', 'Play Near You', '/community/near', ['/community/match']), seg('coaches', 'Coaches', '/coaching'), seg('inbox', 'Inbox', '/community/notifications', ['/community/messages'])] },
  { key: 'wellness', label: 'Wellness', icon: 'orange-heart', color: '#F472B6', web: '/wellness',
    segments: [seg('overview', 'Overview', '/wellness'), seg('skills', 'Mental Skills', '/wellness/skills'), seg('routine', 'My Routine', '/wellness/routine'), seg('recovery', 'Recovery and workload', '/wellness/recovery'), seg('fitness', 'Fitness', '/wellness/fitness'), seg('support', 'Support', '/wellness/support')] },
  { key: 'academy', label: 'Academy', icon: 'books', color: '#2DD4BF', web: '/academy', owns: ['/games'],
    segments: [seg('levels', 'Levels', '/academy', ['/academy/level', '/academy/lesson', '/academy/lessons', '/academy/pathways', '/academy/tracks', '/academy/progress', '/academy/certificate']), seg('match-play', 'Match Play', '/academy/play'), seg('net-plan', 'Net Plan', '/academy/plan'), seg('cricket-iq', 'Cricket IQ', '/academy/iq'), seg('coach-ai', 'Coach AI', '/companion')] },
];

const COACH: HubTab[] = [
  { key: 'students', label: 'Students', icon: 'busts-in-silhouette', color: '#F97316', web: '/form-guide', owns: ['/coach', '/dashboard'], segments: [] },
  { key: 'reviews', label: 'Reviews', icon: 'movie-camera', color: '#F97316', web: '/analyse', segments: [] },
  { key: 'sessions', label: 'Sessions', icon: 'spiral-calendar-pad', color: '#F97316', web: '/coaching?tab=coach', owns: ['/coaching'],
    segments: [seg('mine', 'My sessions', '/coaching?tab=coach'), seg('small-group', 'Small-Group Sessions', '/small-group')] },
  { key: 'messages', label: 'Messages', icon: 'speech-balloon', color: '#F97316', web: '/community/notifications', owns: ['/community/messages'], segments: [] },
  { key: 'community', label: 'Community', icon: 'handshake', color: '#60A5FA', web: '/community', segments: [seg('feed', 'Feed', '/community/feed'), seg('discover', 'Discover', '/community/clubs', ['/community/partnerships']), seg('play', 'Play Near You', '/community/near')] },
];

const PARENT: HubTab[] = [
  { key: 'juniors', label: 'My Juniors', icon: 'family', color: '#A78BFA', web: '/parent/juniors', owns: ['/dashboard', '/parent'], segments: [seg('juniors', 'Juniors', '/parent/juniors'), seg('calendar', 'Calendar', '/parent/calendar')] },
  { key: 'progress', label: 'Progress', icon: 'chart-with-upwards-trend', color: '#A78BFA', web: '/parent/progress', segments: [] },
  { key: 'messages', label: 'Messages', icon: 'speech-balloon', color: '#A78BFA', web: '/parent/messages', segments: [] },
  { key: 'community', label: 'Community', icon: 'handshake', color: '#60A5FA', web: '/parent/community', owns: ['/community'],
    segments: [seg('club', 'Club & Parents', '/community/feed'), seg('junior-space', "My Junior's U-18 Space", '/parent/community')] },
  { key: 'safety', label: 'Safety', icon: 'shield', color: '#A78BFA', web: '/parent/safety', owns: ['/parent/concern'], segments: [] },
];

const ADMIN: HubTab[] = [
  { key: 'home', label: 'Home', icon: 'house-building', color: '#60A5FA', web: '/dashboard', segments: [] },
  { key: 'members', label: 'Members', icon: 'busts-in-silhouette', color: '#F87171', web: '/admin/club/members', owns: ['/admin/club/join'], segments: [seg('members', 'Members', '/admin/club/members'), seg('join', 'Join & invites', '/admin/club/join')] },
  { key: 'coaches', label: 'Coaches', icon: 'graduation-cap', color: '#F97316', web: '/admin/club/coaches', segments: [] },
  { key: 'welfare', label: 'Welfare', icon: 'shield', color: '#F87171', web: '/admin/club/safeguarding', segments: [] },
  { key: 'community', label: 'Community', icon: 'handshake', color: '#60A5FA', web: '/community', segments: [] },
];

/** The Coach menu (top left). Payouts & Pricing lives here, on web and in the app. */
export const COACH_MENU: { key: string; label: string; web: string }[] = [
  { key: 'payouts', label: 'Payouts & Pricing', web: '/coach/payouts' },
  { key: 'qualifications', label: 'Qualifications', web: '/qualifications' },
  { key: 'form-guide', label: 'Form Guide', web: '/form-guide' },
];

const JUNIOR_WELLNESS = new Set(['overview', 'skills', 'support']);

export function tabsFor(role: HubRole, opts: { junior?: boolean } = {}): HubTab[] {
  const all = role === 'coach' ? COACH : role === 'parent' ? PARENT : role === 'admin' ? ADMIN : PLAYER;
  return all.filter((t) => !(opts.junior && t.hideForJunior)).map((t) => {
    if (opts.junior && t.key === 'wellness') return { ...t, segments: t.segments.filter((s) => JUNIOR_WELLNESS.has(s.key)) };
    if (role === 'parent' && t.key === 'juniors') {
      return { ...t, segments: [...t.segments, seg('routine', 'My Routine', '/parent/routine')] };
    }
    return t;
  });
}

/** Where a role lands after signing in: their first tab, as on the phone. Players and club admins keep the Home page. */
export function landingPath(role: HubRole): string {
  return role === 'coach' || role === 'parent' ? tabsFor(role)[0].web : '/dashboard';
}

const pathOf = (web: string) => web.split('?')[0];

/** The tab a page belongs to, with the segment that is open. Null when the page is on no tab. */
export function locate(role: HubRole, pathname: string, search: string, opts: { junior?: boolean } = {}): { tab: HubTab; segment: Segment | null } | null {
  const tabs = tabsFor(role, opts);
  const query = new URLSearchParams(search);
  let best: { tab: HubTab; segment: Segment | null; len: number } | null = null;
  const consider = (tab: HubTab, segment: Segment | null, prefix: string, bonus = 0) => {
    const p = pathOf(prefix);
    const hit = pathname === p || (p !== '/' && pathname.startsWith(`${p}/`));
    if (!hit) return;
    const wantQuery = prefix.includes('?') ? new URLSearchParams(prefix.split('?')[1]) : null;
    if (wantQuery) for (const [k, v] of wantQuery) if (query.get(k) !== v) return;
    const len = p.length + bonus + (wantQuery ? 1000 : 0);
    if (!best || len > best.len) best = { tab, segment, len };
  };
  for (const tab of tabs) {
    consider(tab, null, tab.web);
    for (const o of tab.owns ?? []) consider(tab, null, o, -1);
    for (const s of tab.segments) {
      consider(tab, s, s.web, 1);
      for (const o of s.owns ?? []) consider(tab, s, o, 1);
    }
  }
  const b = best as { tab: HubTab; segment: Segment | null } | null;
  return b ? { tab: b.tab, segment: b.segment } : null;
}

/** The tabs as the phone bar on the website shows them. */
export function barFor(role: HubRole, opts: { junior?: boolean } = {}): { href: string; label: string; icon: string; color: string }[] {
  return tabsFor(role, opts).map((t) => ({ href: t.web, label: t.label, icon: t.icon, color: t.color }));
}
