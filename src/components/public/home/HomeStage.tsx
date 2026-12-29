'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PublicNav } from '../PublicNav';
import { HERO_REPLAY_EVENT } from '@/lib/marketing/routes';
import { initMotion } from '@/components/v6/motion';

/**
 * Hosts the homepage and runs the protected opening animation (preloader, hero symbol, hero entrance) through the existing engine.
 *
 * The opening plays once per eligible entry: first arrival, a full refresh, coming back from another page, the logo or a Home link,
 * the browser's back and forward buttons, and a restore from the back/forward cache. Each of those either mounts this component
 * afresh (client navigation, refresh) or is turned into a new `run` here (logo on Home, bfcache restore), which remounts the stage
 * so the overlay and hero markup are rebuilt before the engine starts. Re-renders, resizes, scrolling, tab changes and anchor
 * clicks never change `run`, so they never replay it. See docs/design-v7-clean/creative-redesign/HOME_ANIMATION_REPLAY.md.
 */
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
  "(function(){var f=function(){if(!window.__suEngine)window.__suSkip=true};document.addEventListener('pointerdown',f,true);document.addEventListener('keydown',f,true);document.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('[data-skip]'))f()},true)})();";

export function HomeStage({ children }: { children: ReactNode }) {
  const [run, setRun] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);
  const firstStart = useRef<number | null>(null);

  // Replay triggers that happen while this page stays mounted.
  useEffect(() => {
    const again = () => { window.scrollTo(0, 0); setRun((n) => n + 1); };
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) again(); };
    window.addEventListener(HERO_REPLAY_EVENT, again);
    window.addEventListener('pageshow', onShow);
    return () => { window.removeEventListener(HERO_REPLAY_EVENT, again); window.removeEventListener('pageshow', onShow); };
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
    window.scrollTo(0, 0);
    if (run === 0 && firstStart.current === null) firstStart.current = entryStartFor();
    const m = initMotion(root, run === 0 ? (firstStart.current ?? 0) : performance.now());
    return () => m.destroy();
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
