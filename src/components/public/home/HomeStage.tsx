'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
import { PublicNav } from '../PublicNav';
import { HERO_REPLAY_EVENT } from '@/lib/marketing/routes';
import { initMotion } from '@/components/v6/motion';

/**
 * Hosts the homepage and runs the protected opening animation (preloader, hero symbol, hero entrance) through the existing engine.
 *
 * The opening plays on: first arrival, a manual or hard refresh, and an intentional Home navigation (the SHIFTUP logo or any Home link,
 * which is recorded by HomeIntent just before the navigation). It does NOT play for browser Back or Forward, for a restore from the
 * back/forward cache, for anchor links, resizes, orientation changes or tab changes. Those entries skip the opening (the engine's own
 * skip path) and put the visitor back at the scroll position they left, which is saved while Home is mounted.
 * See docs/design-v7-clean/creative-redesign/HOME_ANIMATION_REPLAY.md.
 */
export const HOME_INTENT_KEY = 'su-home-intent';
const HOME_Y_KEY = 'su-home-y';
const ss = {
  get: (k: string) => { try { return window.sessionStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { window.sessionStorage.setItem(k, v); } catch { /* storage is optional */ } },
  del: (k: string) => { try { window.sessionStorage.removeItem(k); } catch { /* storage is optional */ } },
};
/** Decides, once per mount, whether this entry plays the opening ('play') or restores the page as the visitor left it ('restore'). */
function entryMode(): 'play' | 'restore' {
  const intent = ss.get(HOME_INTENT_KEY) === '1';
  ss.del(HOME_INTENT_KEY);
  if (intent) return 'play';
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const docLanding = !docEntryConsumed && !!nav && new URL(nav.name).pathname === window.location.pathname;
    if (docLanding) {
      const back = nav!.type === 'back_forward' && ss.get(HOME_Y_KEY) !== null;
      if (back) docEntryConsumed = true;
      return back ? 'restore' : 'play';
    }
  } catch { /* fall through */ }
  // A client-side entry with no recorded intent is the browser's Back or Forward button (or a route restore).
  return docEntryConsumed && ss.get(HOME_Y_KEY) !== null ? 'restore' : 'play';
}
let docEntryConsumed = false;
/** performance.now() value this entry counts its hard cap from: 0 (page start) for the document load that landed on Home, the moment of entry for every other entry. */
function entryStartFor(): number {
  if (docEntryConsumed) return performance.now();
  docEntryConsumed = true;
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (nav && new URL(nav.name).pathname === window.location.pathname) return 0;
  } catch { /* fall through */ }
  return performance.now();
}

/* Runs from the server HTML, before hydration: a press on Skip (or any key or pointer press) made while the page is still loading is remembered,
   and the engine honours it on start. Inert once the engine has started. */
const EARLY_SKIP_GUARD =
  "(function(){try{var n=performance.getEntriesByType('navigation')[0],s=window.sessionStorage;if(n&&n.type==='back_forward'&&s.getItem('su-home-y')!==null&&s.getItem('su-home-intent')!=='1')document.documentElement.setAttribute('data-su-restore','1')}catch(e){}})();(function(){var f=function(){if(!window.__suEngine)window.__suSkip=true};document.addEventListener('pointerdown',f,true);document.addEventListener('keydown',f,true);document.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('[data-skip]'))f()},true)})();";

export function HomeStage({ children }: { children: ReactNode }) {
  const [run, setRun] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);
  const firstStart = useRef<number | null>(null);
  const mode = useRef<'play' | 'restore' | null>(null);

  // Decide the entry before the first paint. On Back or Forward the overlay is hidden through the data-su-restore attribute, so it never
  // shows, and the saved scroll position is put back at once instead of resetting to the top first.
  useIsoLayoutEffect(() => {
    if (mode.current === null) mode.current = entryMode();
    const root = document.documentElement;
    if (mode.current === 'restore') {
      root.setAttribute('data-su-restore', '1');
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      const y = Number(ss.get(HOME_Y_KEY) ?? 0) || 0;
      window.scrollTo(0, y);
    } else {
      root.removeAttribute('data-su-restore');
    }
  }, []);

  // Replay triggers that happen while this page stays mounted.
  useEffect(() => {
    const again = () => { document.documentElement.removeAttribute('data-su-restore'); window.scrollTo(0, 0); setRun((n) => n + 1); };
    window.addEventListener(HERO_REPLAY_EVENT, again);
    return () => { window.removeEventListener(HERO_REPLAY_EVENT, again); };
  }, []);

  // Remember where the visitor is, so Back, Forward and bfcache-less returns can put them back.
  useEffect(() => {
    let t = 0;
    const save = () => { ss.set(HOME_Y_KEY, String(Math.round(window.scrollY))); };
    const onScroll = () => { window.clearTimeout(t); t = window.setTimeout(save, 60); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', save);
    // A click on any link saves at once, before the router can move the page.
    document.addEventListener('click', save, true);
    return () => { window.clearTimeout(t); window.removeEventListener('scroll', onScroll); window.removeEventListener('pagehide', save); document.removeEventListener('click', save, true); };
  }, []);

  // Every entry starts at the top, so the browser must not restore an old scroll position underneath the opening.
  useEffect(() => {
    const prev = 'scrollRestoration' in history ? history.scrollRestoration : null;
    if (prev) history.scrollRestoration = 'manual';
    // The engine hides the header while scrolling down; keyboard focus inside it brings it back.
    const nav = hostRef.current?.querySelector<HTMLElement>('[data-nav]');
    const reveal = () => { if (nav) { nav.style.transform = 'none'; nav.style.opacity = '1'; } };
    nav?.addEventListener('focusin', reveal);
    return () => { if (prev) history.scrollRestoration = prev; nav?.removeEventListener('focusin', reveal); };
  }, []);

  // One engine per run. Strict Mode's mount, cleanup, mount is harmless: the first handle is cancelled before it does anything visible.
  useEffect(() => {
    const root = hostRef.current?.querySelector<HTMLElement>('[data-su-root]');
    if (!root) return;
    if (mode.current === null) mode.current = run === 0 ? entryMode() : 'play';
    if (run > 0) document.documentElement.removeAttribute('data-su-restore');
    const restore = run === 0 && mode.current === 'restore';
    let timers: number[] = [];
    if (restore) {
      // Back/Forward: no opening. The engine's skip path clears the overlay, then the saved position is put back once layout has settled.
      (window as unknown as { __suSkip?: boolean }).__suSkip = true;
      const y = Number(ss.get(HOME_Y_KEY) ?? 0) || 0;
      const put = () => { if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y); };
      [0, 120, 400, 900, 1600].forEach((ms) => timers.push(window.setTimeout(put, ms)));
    } else {
      ss.del(HOME_Y_KEY);
      window.scrollTo(0, 0);
    }
    if (run === 0 && firstStart.current === null) firstStart.current = restore ? performance.now() : entryStartFor();
    const m = initMotion(root, run === 0 ? (firstStart.current ?? 0) : performance.now());
    return () => { timers.forEach((id) => window.clearTimeout(id)); timers = []; m.destroy(); };
  }, [run]);

  return (
    <div className="pub pub-home" ref={hostRef}>
      <script dangerouslySetInnerHTML={{ __html: EARLY_SKIP_GUARD }} />
      <noscript><style>{'#loader{display:none!important}'}</style></noscript>
      <div key={run} data-su-root="">
        <div id="loader">
          <button type="button" data-skip="" aria-label="Skip the opening animation">Skip intro</button>
        </div>
        <a href="#main" className="pub-skip">Skip to main content</a>
        <PublicNav />
        <div id="scroll-container">
          <main id="main">{children}</main>
        </div>
      </div>
    </div>
  );
}
