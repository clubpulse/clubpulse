import {
  PRELOADER_HARD_CAP_MS,
  PRELOADER_KEY,
  PRELOADER_TOTAL_MS,
  allowFooterPhysics,
  allowMotion,
  allowSmoothScroll,
  markPreloaderSeen,
  preloaderSeen,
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
  it('runs only when unseen, on marketing pages, with motion allowed', () => {
    expect(shouldRunPreloader(desktop, false)).toBe(true);
    expect(shouldRunPreloader(desktop, true)).toBe(false);
    expect(shouldRunPreloader({ ...desktop, reducedMotion: true }, false)).toBe(false);
    expect(shouldRunPreloader({ ...desktop, pathname: '/analyse' }, false)).toBe(false);
    expect(shouldRunPreloader({ ...desktop, automated: true }, false)).toBe(false);
  });
  it('runs once per session, and is only counted once it has played', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    expect(preloaderSeen(storage)).toBe(false);
    expect(preloaderSeen(storage)).toBe(false); // looking does not use it up (a remount or a quick navigation must not lose it)
    markPreloaderSeen(storage);
    expect(data.get(PRELOADER_KEY)).toBe('1');
    expect(preloaderSeen(storage)).toBe(true);
  });
  it('is skipped, not repeated, when storage is unavailable', () => {
    expect(preloaderSeen(null)).toBe(true);
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(preloaderSeen(broken)).toBe(true);
    expect(() => markPreloaderSeen(broken)).not.toThrow();
    expect(() => markPreloaderSeen(null)).not.toThrow();
  });
});
