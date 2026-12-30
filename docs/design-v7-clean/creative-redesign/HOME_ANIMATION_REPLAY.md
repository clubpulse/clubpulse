# Homepage opening animation: replay on every entry

Owner-authorised behaviour change (the only one made to the protected animation). Timing, easing, geometry and sequence of the opening are untouched.

## Original behaviour
- `src/components/v6/motion.ts` `preload()` read `sessionStorage['su-preloaded']` and skipped the opening if set; it was set when the opening finished. So the opening played once per browser session.
- `src/components/site/motion/gates.ts` (`shouldRunPreloader`, `preloaderSeen`, `markPreloaderSeen`) applied the same once-per-session rule to the other engine.
- The preloader hard cap (8 s) was measured from page start, so on a client-side return it could be spent already.
- The logo `shiftup:replay-hero` event only replayed the hero entrance, never the preloader.

## Change
- Session suppression removed in both engines (`motion.ts`, `gates.ts`, `start.ts`); `shouldRunPreloader` is now true only on `/` when motion is allowed and the browser is not automated.
- `src/components/public/home/HomeStage.tsx` owns the homepage root. It remounts the stage (key) and re-runs `initMotion` on: first arrival, every full load, return from another page (component mounts again), logo or Home link click on `/` (`shiftup:replay-hero`), and `pageshow` with `persisted` (bfcache). Back and Forward to Home remount the page, so they replay through the same path. Nothing else triggers it (no resize, scroll, tab, state or anchor listener).
- Cleanup: effect cleanup calls `destroy()` (engine tweens, listeners, timeouts); `__su` guard prevents a double mount; the global `ScrollTrigger.killAll` was removed so one page cannot kill another's triggers; `initMotion` failure now falls through to the final state (never a blank page).
- Return navigation: hard cap is measured from the entry time passed to `initMotion`, not page start.
- Skip: armed from engine start, and an inline guard in the server HTML records a press made before hydration, so Skip works immediately on every playback. Scroll lock and overflow are released on skip and on finish. Reduced motion goes straight to the final state.
- `history.scrollRestoration` is set to `manual` on Home so a returning visitor starts at the top of the replay.

## Test matrix (real Chrome via Playwright against a frozen copy of this branch, `next dev --webpack`, 1440x900 unless stated)
Script: `matrix.js` (not committed; run from a scratch directory). A replay is counted as a new `#loader` element appearing in the DOM.

| Case | Result |
|---|---|
| First arrival: opening plays once | pass |
| First arrival: Skip works at once, scroll free (no overflow lock) | pass |
| Refresh | pass (plays once) |
| Hard refresh (cache disabled) | pass |
| Home, Analysis, Home (link) | pass, plays exactly once, Skip works, scroll free |
| Home, Academy, Home | pass, same |
| Home, Pricing, Home | pass, same |
| Logo click while on Home (scrolled 1200px) | pass, replays once, back at top |
| Browser Back to Home | pass, replays, Skip works |
| Forward then Back to Home | pass, replays |
| Five consecutive returns, Skip on each | pass, plays once each |
| Listener growth over those five returns (window/document scroll, resize, wheel, pointer, touch, mouse) | none (net add minus remove identical to baseline) |
| Skip pressed before hydration | pass (honoured when the engine starts) |
| No replay on resize, scroll, `#how` anchor click, tab click, synthetic `visibilitychange` | pass |
| Reduced motion | pass, no loader, content visible, scroll free |
| 390px mobile (touch): plays, Skip works, scroll free, no horizontal overflow | pass |
| `pageshow` with `persisted: true` | simulated by dispatching the event, replay starts: pass. A real bfcache restore was not obtainable (dev pages are not bfcache-eligible), so real bfcache is **not verified**. |

Recordings: `recordings/replay-after-return.mp4` (Home, scroll, Pricing, logo back to Home, opening plays again) and `recordings/replay-after-refresh.mp4` (Home, refresh, opening plays again). Force-added because `*.mp4` is gitignored.

## Not verified
- Real bfcache restore (see above); production build timing (all runs used `next dev`, where hydration takes several seconds, so early-skip waits are long).
- ScrollTrigger instance count was not read directly (GSAP is not on `window`); duplicate timelines were checked indirectly through listener counts and the single-loader-per-entry check.
- Safari and Firefox.
