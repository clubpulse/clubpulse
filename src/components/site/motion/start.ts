import { HERO_REPLAY_EVENT } from '@/lib/marketing/routes';
import { allowFooterPhysics, allowMotion, allowSmoothScroll, markPreloaderSeen, preloaderSeen, shouldRunPreloader, type MotionEnv } from './gates';
import type { FooterPhysics } from './footer-physics';
import { runPreloader, type Preloader } from './preloader';
import { createReveals, type Libs, type Reveals } from './reveal';
import { createSmoothScroll, type SmoothScroll } from './smooth-scroll';

const REDUCED = '(prefers-reduced-motion: reduce)';

function sessionStore(): Storage | null {
  try { return window.sessionStorage; } catch { return null; }
}

export function readEnv(pathname: string | null | undefined): MotionEnv {
  return {
    pathname,
    width: window.innerWidth,
    reducedMotion: window.matchMedia(REDUCED).matches,
    finePointer: window.matchMedia('(pointer: fine)').matches,
    automated: navigator.webdriver === true,
  };
}

/**
 * Boots the motion for one marketing page and returns a function that undoes all of it.
 * Order matters: the preloader is plain DOM and starts at once (no waiting for libraries); the libraries load in
 * parallel; the hero headline is hidden as soon as they arrive and plays when the preloader lets go.
 * Everything is re-checked against gates.ts on resize and when the reduced-motion setting changes.
 */
export async function startMotion(pathname: string | null | undefined, isDisposed: () => boolean): Promise<() => void> {
  const root = document.querySelector<HTMLElement>('.su-site');
  if (!root || !allowMotion(readEnv(pathname))) return () => {};

  const store = sessionStore();
  const seen = preloaderSeen(store);
  let preloader: Preloader | null = null;
  let releaseHero: () => void = () => {};
  const heroGate = new Promise<void>((r) => { releaseHero = r; });
  if (shouldRunPreloader(readEnv(pathname), seen)) {
    preloader = runPreloader(releaseHero);
    void preloader.done.then((completed) => { if (completed) markPreloaderSeen(store); }); // counted once it has played, so a remount or quick click-away does not lose it
  } else releaseHero();

  const [{ gsap }, { ScrollTrigger }, { default: SplitType }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger'), import('split-type')]);
  if (isDisposed()) { preloader?.cancel(); return () => {}; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  const libs: Libs = { g: gsap, ST: ScrollTrigger, Split: SplitType };

  let reveals: Reveals | null = null;
  let smooth: SmoothScroll | null = null;
  let physics: FooterPhysics | null = null;
  let physicsLoading = false;
  let stopped = false;

  reveals = createReveals(libs, root, { hover: allowSmoothScroll(readEnv(pathname)) });
  reveals.hideHero();
  void heroGate.then(() => { if (!stopped) reveals?.playHero(0.05); });

  // Logo click on the home page replays the hero: wait for React to swap the headline, then split and play the new one.
  let replayTimer = 0;
  const onReplay = () => {
    window.clearTimeout(replayTimer);
    replayTimer = window.setTimeout(() => { if (stopped) return; reveals?.hideHero(); reveals?.playHero(0.1); }, 60);
  };
  window.addEventListener(HERO_REPLAY_EVENT, onReplay);

  // Smooth scroll and footer physics follow the gates live: on only when every condition holds, off the moment one stops.
  const sync = () => {
    if (stopped) return;
    const env = readEnv(pathname);
    if (!allowMotion(env)) { stop(); return; }
    const wantSmooth = allowSmoothScroll(env);
    if (wantSmooth && !smooth) smooth = createSmoothScroll(gsap);
    if (!wantSmooth && smooth) { smooth.destroy(); smooth = null; }
    const canvas = root.querySelector<HTMLCanvasElement>('canvas[data-physics]');
    if (canvas && allowFooterPhysics(env) && !physics && !physicsLoading) {
      physicsLoading = true;
      void import('./footer-physics')
        .then(({ createFooterPhysics }) => createFooterPhysics(canvas, gsap))
        .then((p) => { if (stopped || !allowFooterPhysics(readEnv(pathname))) p?.destroy(); else physics = p; })
        .catch(() => {})
        .finally(() => { physicsLoading = false; });
    }
    if (!allowFooterPhysics(env) && physics) { physics.destroy(); physics = null; }
  };

  let raf = 0;
  const onResize = () => { if (!raf) raf = window.requestAnimationFrame(() => { raf = 0; sync(); ScrollTrigger.refresh(); }); };
  const mql = window.matchMedia(REDUCED);
  window.addEventListener('resize', onResize);
  mql.addEventListener('change', sync);

  function stop() {
    if (stopped) return;
    stopped = true;
    window.removeEventListener('resize', onResize);
    window.removeEventListener(HERO_REPLAY_EVENT, onReplay);
    mql.removeEventListener('change', sync);
    window.clearTimeout(replayTimer);
    if (raf) window.cancelAnimationFrame(raf);
    preloader?.cancel();
    smooth?.destroy();
    physics?.destroy();
    reveals?.destroy();
    smooth = null;
    physics = null;
    reveals = null;
  }

  // Smooth scrolling waits for the preloader so the page is not moved while the overlay is up.
  void (preloader ? preloader.done : Promise.resolve(true)).then(sync);
  return stop;
}
