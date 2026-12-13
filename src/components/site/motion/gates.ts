/**
 * The rules for when the marketing motion engine may run. Pure functions, so they can be tested without a browser.
 *
 * - Smooth scrolling is strictly desktop + marketing pages + motion allowed. It is off on phones and tablets (under 1060px),
 *   for people who prefer reduced motion, for touch-first devices, and anywhere that is not a marketing page (the signed-in app).
 * - The preloader runs once per browser session, never for reduced motion, and never longer than PRELOADER_HARD_CAP_MS.
 */

export const DESKTOP_MIN_WIDTH = 1060;
export const PRELOADER_KEY = 'su-preloaded';

/** Seconds for each preloader beat: Grassroots in and held, fade the rest, Grassroots out and Greatness in, hold and zoom out. About 5.5s end to end. */
export const PRELOADER_STEPS = [1.9, 0.3, 1.8, 1.2] as const;
export const PRELOADER_TOTAL_MS = Math.round(PRELOADER_STEPS.reduce((a, b) => a + b, 0) * 1000);
/** Whatever happens, the overlay is gone by then. */
export const PRELOADER_HARD_CAP_MS = 8000;

/** Public marketing routes that are wrapped in SiteChrome. Everything else (the signed-in app, auth, checkout) is excluded. */
const MARKETING_EXACT = new Set(['/', '/faq', '/pricing', '/safeguarding', '/scores']);
const MARKETING_PREFIXES = ['/roles/', '/pillars/'];

export function isMarketingPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return MARKETING_EXACT.has(p) || MARKETING_PREFIXES.some((x) => p.startsWith(x));
}

export type MotionEnv = {
  pathname: string | null | undefined;
  width: number;
  reducedMotion: boolean;
  finePointer: boolean;
  /** navigator.webdriver: crawlers and test runners skip the preloader. */
  automated?: boolean;
};

/** Any motion at all (split text, scroll choreography, hover effects). */
export function allowMotion(env: MotionEnv): boolean {
  return isMarketingPath(env.pathname) && !env.reducedMotion;
}

/** Lerped, wheel-driven smooth scrolling. Desktop marketing pages only. */
export function allowSmoothScroll(env: MotionEnv): boolean {
  return allowMotion(env) && env.width >= DESKTOP_MIN_WIDTH && env.finePointer;
}

/** The footer letters fall under physics only with a mouse, on desktop. */
export function allowFooterPhysics(env: MotionEnv): boolean {
  return allowSmoothScroll(env);
}

export function shouldRunPreloader(env: MotionEnv, alreadySeen: boolean): boolean {
  return allowMotion(env) && !alreadySeen && !env.automated;
}

type Store = Pick<Storage, 'getItem' | 'setItem'> | null;

/** Has the preloader already been seen this session? Storage can throw (private mode), in which case it counts as seen: skipped rather than repeated. */
export function preloaderSeen(storage: Store): boolean {
  if (!storage) return true;
  try {
    return storage.getItem(PRELOADER_KEY) === '1';
  } catch {
    return true;
  }
}

/** Call when the preloader has played out (or been skipped), not when it starts: a page left or remounted mid-way has not shown it yet. */
export function markPreloaderSeen(storage: Store): void {
  try {
    storage?.setItem(PRELOADER_KEY, '1');
  } catch {
    /* storage unavailable: nothing to remember */
  }
}
