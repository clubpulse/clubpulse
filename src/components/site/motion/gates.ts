/**
 * The rules for when the marketing motion engine may run. Pure functions, so they can be tested without a browser.
 *
 * - Smooth scrolling is strictly desktop + marketing pages + motion allowed. It is off on phones and tablets (under 1060px),
 *   for people who prefer reduced motion, for touch-first devices, and anywhere that is not a marketing page (the signed-in app).
 * - The preloader belongs to the homepage only. It plays on every eligible entry to the homepage (there is no once-per-session suppression),
 *   never for reduced motion, and never longer than PRELOADER_HARD_CAP_MS.
 */

export const DESKTOP_MIN_WIDTH = 1060;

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

/** Only the homepage has an opening. Every eligible entry to it plays the opening; nothing is remembered between entries. */
export function shouldRunPreloader(env: MotionEnv): boolean {
  const p = env.pathname && env.pathname.length > 1 ? env.pathname.replace(/\/+$/, '') : env.pathname;
  return p === '/' && allowMotion(env) && !env.automated;
}
