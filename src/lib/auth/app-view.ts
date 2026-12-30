// Shared by the app sign-in handoff (/auth/app-session) and the page shell.

/** Set when pages are being shown inside the phone app's web view. */
export const APP_VIEW_COOKIE = 'cp_app';

// Pages the phone app is allowed to open in its web view. Anything else falls back to the first.
const APP_PATHS = [
  '/analyse',
  '/dashboard',
  '/onboarding',
  '/sessions',
  '/highlights',
  '/highlights/sessions',
  '/coaching-history',
  '/development',
  '/player-report',
  '/log-performance',
  '/coaching',
  '/qualifications',
  '/mentor-match',
  '/opposition-intel',
  '/cricket-cv',
  '/form-guide',
  '/companion',
  '/coach',
  '/coach/payouts',
  '/small-group',
  '/parent/juniors',
  '/parent/calendar',
  '/parent/progress',
  '/parent/routine',
  '/parent/messages',
  '/parent/community',
  '/parent/safety',
  '/parent/concern',
  '/community',
  '/community/fantasy',
  '/community/feed',
  '/community/near',
  '/community/notifications',
  '/community/clubs',
  '/community/partnerships',
  '/academy/play',
  '/academy/plan',
  '/marketplace',
  '/kit-discounts',
  '/academy/coach',
  '/analyse/replay',
];

// Whole sections the app may open at any depth. A path under these needs no entry of its own, so a new Wellness or
// Academy page can never fall through to the first entry (Analyse) because someone forgot to list it.
// A parent's child pages (/parent/juniors/new, /parent/juniors/<id>) and a coach-outreach contact page sit under their tab.
const APP_PREFIXES = ['/wellness', '/academy', '/sessions', '/parent/juniors', '/parent/community', '/parent/routine', '/parent/progress', '/coaching/rate'];

// Retired pages and where their old links go now. Matches the redirects in next.config.ts.
export const LEGACY_WELLNESS_PATHS: Record<string, string> = {
  '/wellbeing': '/wellness',
  '/match-mood': '/wellness',
  '/injury-intel': '/wellness/recovery',
};

const BALL_REPLAY = /^\/net-lab-replay\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The page to land on: an allowed path with its query string, never another site. */
export function safeAppPath(next: string | null | undefined): string {
  const fallback = APP_PATHS[0];
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return fallback;
  const [rawPath, query] = next.split('#')[0].split('?');
  const path = LEGACY_WELLNESS_PATHS[rawPath] ?? rawPath;
  // one ball's replay: its id and nothing but ?embed=1
  if (BALL_REPLAY.test(path)) return query === undefined || query === 'embed=1' ? (query ? `${path}?${query}` : path) : fallback;
  if (!APP_PATHS.includes(path) && !APP_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return fallback;
  return query ? `${path}?${query}` : path;
}

/**
 * True when the request could have come from another website. The app's web view sends no
 * Origin (or "null") on its first request; a form on someone else's site always sends theirs.
 * Without this check another site could sign a visitor's browser in to an account it controls.
 */
export function isCrossSite(origin: string | null, fetchSite: string | null, ownOrigin: string): boolean {
  if (fetchSite === 'cross-site') return true;
  if (!origin || origin === 'null') return false;
  return origin !== ownOrigin;
}
