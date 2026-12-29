# Changed tests

## CR-E
- `src/__tests__/brand-logo.test.ts`, "footer and legal headers use the larger size too": the legal pages no longer contain their own `<BrandLogo>`; their header is the public shell's nav (36px high logo, about 143px wide). The assertion for `LegalPage.tsx` was replaced by a check that legal pages render inside `PublicShell` and that the shell logo is at least 36px high. The MarketingFooter check is unchanged. Reason: superseded visual structure, not weakened intent.

## CR-A
- `src/__tests__/site-motion-gates.test.ts`: the opening animation is no longer a once-per-session event, so the tests that asserted `PRELOADER_KEY`, `preloaderSeen` and `markPreloaderSeen` (suppression after the first play) were removed along with those exports in `src/components/site/motion/gates.ts`. Replaced by: the preloader is allowed only on the homepage path when motion is allowed and the browser is not automated; no session state is read or written; the removed helpers are undefined. Reason: owner-authorised animation behaviour change (replay on every eligible Home entry), see `HOME_ANIMATION_REPLAY.md`. Intent for reduced motion, automation and non-home paths is unchanged.
