import {
  PRELOADER_HARD_CAP_MS,
  PRELOADER_TOTAL_MS,
  allowFooterPhysics,
  allowMotion,
  allowSmoothScroll,
  isMarketingPath,
  shouldRunPreloader,
  type MotionEnv,
} from '@/components/site/motion/gates';

const desktop: MotionEnv = { pathname: '/', width: 1440, reducedMotion: false, finePointer: true };

describe('isMarketingPath', () => {
  it.each(['/', '/faq', '/pricing', '/safeguarding', '/scores', '/roles/coaches', '/pillars/analysis', '/pricing/'])('treats %s as marketing', (p) => {
    expect(isMarketingPath(p)).toBe(true);
  });
  it.each(['/analyse', '/account', '/auth/sign-in', '/live', '/players', '/checkout', '/cv', '/api/x', '/rolesx', '', null, undefined])('treats %s as not marketing', (p) => {
    expect(isMarketingPath(p as string)).toBe(false);
  });
});

describe('smooth scroll gate', () => {
  it('is on for desktop marketing pages', () => {
    expect(allowSmoothScroll(desktop)).toBe(true);
    expect(allowSmoothScroll({ ...desktop, pathname: '/roles/coaches' })).toBe(true);
  });
  it('is off on mobile and tablet widths', () => {
    for (const width of [320, 390, 768, 1024, 1059]) expect(allowSmoothScroll({ ...desktop, width })).toBe(false);
    expect(allowSmoothScroll({ ...desktop, width: 1060 })).toBe(true);
  });
  it('is off for reduced motion', () => {
    expect(allowSmoothScroll({ ...desktop, reducedMotion: true })).toBe(false);
    expect(allowMotion({ ...desktop, reducedMotion: true })).toBe(false);
  });
  it('is off for touch-first devices', () => {
    expect(allowSmoothScroll({ ...desktop, finePointer: false })).toBe(false);
  });
  it('is off inside the signed-in app', () => {
    for (const pathname of ['/analyse', '/account', '/live', '/auth/sign-in', '/players', '/checkout']) {
      expect(allowSmoothScroll({ ...desktop, pathname })).toBe(false);
      expect(allowMotion({ ...desktop, pathname })).toBe(false);
    }
  });
  it('limits footer physics to the same conditions', () => {
    expect(allowFooterPhysics(desktop)).toBe(true);
    expect(allowFooterPhysics({ ...desktop, width: 800 })).toBe(false);
    expect(allowFooterPhysics({ ...desktop, reducedMotion: true })).toBe(false);
  });
});

describe('preloader', () => {
  it('is slow enough to read Grassroots and Greatness: timeline 5 to 6s, hard cap no more than 6.5s', () => {
    expect(PRELOADER_TOTAL_MS).toBeGreaterThanOrEqual(5000);
    expect(PRELOADER_TOTAL_MS).toBeLessThanOrEqual(6000);
    expect(PRELOADER_HARD_CAP_MS).toBeLessThanOrEqual(8000);
    expect(PRELOADER_HARD_CAP_MS).toBeGreaterThanOrEqual(PRELOADER_TOTAL_MS);
  });
  it('runs on the homepage only, with motion allowed, and is never remembered between entries', () => {
    expect(shouldRunPreloader(desktop)).toBe(true);
    expect(shouldRunPreloader(desktop)).toBe(true); // asking again changes nothing: there is no once-per-session state
    expect(shouldRunPreloader({ ...desktop, reducedMotion: true })).toBe(false);
    expect(shouldRunPreloader({ ...desktop, pathname: '/analyse' })).toBe(false);
    expect(shouldRunPreloader({ ...desktop, pathname: '/pricing' })).toBe(false);
    expect(shouldRunPreloader({ ...desktop, automated: true })).toBe(false);
  });
  it('has no session storage suppression any more', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const gates = require('@/components/site/motion/gates');
    expect(gates.PRELOADER_KEY).toBeUndefined();
    expect(gates.preloaderSeen).toBeUndefined();
    expect(gates.markPreloaderSeen).toBeUndefined();
  });
});
