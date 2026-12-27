# Phase 1.1 review: corrections after independent design and editorial review

Branch `design/shiftup-v7-phase-1`, from `db8ca1cb`. Not merged, not deployed, no Phase 2 work. All checks below were run in a sandbox. **Nothing was verified on a physical phone or on production.**

## 1. Brand protection
- Brand diff against the parent (`5c789450`): `v6.css` changes are additive tokens plus a paragraph alignment fix. `--su-ink`, lime, pillar colours, logo and public assets: no changes (`git diff 5c789450 -- public` empty; no logo file touched).
- Carbon, Ivory, Forest, Graphite are used only as section surfaces (Features, How it works, Roadmap). Visual note: the Forest roadmap and Carbon features backgrounds read as a clear hue shift from navy at the seams. Coherent but a design call for the owner.
- Uppercase restored for the brand statement, section kickers and the hero supporting display heading. Interface labels, buttons, nav and body stay sentence case.

## 2. Editorial pass (corrected strings)
"Coach AI" capitalised; "1 of 3 drills completed"; "Readiness check-in"; "Today's training"; "Wicketkeeper"; "Technical focus"; "Front arm" used consistently; "Short drill plans built around your fix" replaced by "Short drill plans matched to your technical focus"; "High arm" removed; "Start free" became "Start for free". Metadata title "ShiftUp | Cricket Analysis, Coaching & Development" with a description limited to verified functionality. Remaining editorial issues: marketing earn tables on `/scores`, tier multipliers, "DBS-verified coaches only", "wellness never shown on junior accounts", Club plan pricing, Net Lab status are unverified claims and were not changed. Unused legacy files (`DesignPage.tsx`, `RoleShowcase.tsx`, `site-data.json`) still contain old text but are not routed.

## 3. Safeguarding and Community (source-verified)
Enforced in code: `communityOpen()`, `juniorsOpen()` (`COMMUNITY_JUNIORS_ENABLED`, off by default), cross-band and junior DM flags, `JuniorHold` layout for under-18s, all `/api/community/*` routes 404 when closed, approval routes gate on `juniorsOpen()`, nav menu and launch hrefs. Existing `community.*` tests pass in the full Jest run. Reported production config: Community on for adults on web, `EXPO_PUBLIC_COMMUNITY_ENABLED=false`, juniors flag absent. Public copy now says "Adults only for now", not open to under-18s, not in the phone app, and drops age-banded and parent-enabled claims. Flags were not changed. Limitation: the encrypted `UNDER_18_LOCK_ENABLED` value was not read.

## 4. Scores
See `SCORES_CONVERSION_AUDIT.md`. Inconsistency confirmed; no conversion published; escalated.

## 5. Coach AI
Route requires auth, under-18 lock, rate limit, paid access when `NEXT_PUBLIC_PLAYER_CHECKOUT` is on, and `ANTHROPIC_API_KEY`. Those production values are encrypted, so end-user availability **cannot be confirmed**. Homepage "live" claims removed; the conversation is labelled an illustration. No entitlement or flag changed.

## 6. Check-in duration
"Ten seconds" removed from the homepage, nav, Wellness page and pillar copy. Workflow unchanged.

## 7. Generated template maintenance
The `*.template.tsx` headers said auto-generated (dc2tsx.py). The generator and `.dc.html` sources are not in the repo and the files have been hand-edited in git history. Headers now say the committed files are the maintained source. Risk: regenerating from any external copy would overwrite V7 copy. No generator was invented.

## 8. Visual review
Before/after captured at 1440 and 390 against the parent commit (`screenshots/before|after`) in Chromium with the real Barlow Condensed 800 and Inter (via local copies of the same fonts substituted for the Google fetch, review only, not in the repo). Reviewed: intro, hero, nav, How it works, pillar panels, role demos, features, roadmap, final CTA, footer. Not captured in this session: 320, 768, 1024, 1920 screenshots, other public pages after the shared nav change, and a reliable mobile nav-open "after" frame. 320 overflow was fixed earlier by a heading minimum size but not re-shot. Typography approval is **not blocked** for fonts but visual approval is partial.

## 9. Animation
Verified in Chromium: hero visible after skip; horizontal pillar section translates across scroll (about -575, -2874, -4848 px); Player/Coach/Parent switching changes content; phone showcase tabs present (8); footer canvas present; no console errors; reduced motion shows the hero with no loader. **Not verified:** the preloader (it is deliberately disabled when `navigator.webdriver` is set, so only source and unit tests cover it), hero replay, footer physics interaction, Firefox, WebKit.

## 10. Accessibility
Computed contrast: Ivory 15.4 (text), 5.8 (grey); Carbon 18.8 (white), 9.1 (70% white); Forest 16.1 (white), 12.6 (lime); Graphite 14.8. One main heading; headings nested H1, H2, H3. Keyboard: focus visible (2px outline) on all tabbed items; dropdown opens on focus, closes on Escape and returns focus to the trigger; mobile menu opens and sets `aria-expanded`. No unnamed controls. Nav, hero and demo controls are at least 44px; footer links are 28px tall (above the WCAG 2.2 24px minimum, below the 44px target). Not tested: screen readers, physical devices, Firefox, WebKit. **No WCAG conformance claim is made.**

## 11. Engineering
Web `tsc`, Expo `tsc`, ESLint, emoji lint, stack lint: pass. Jest: 250 suites passed, 2 skipped; 2,779 tests passed. `home.v7-phase-1.test.ts` updated for the uppercase decision and extended for the Phase 1.1 claims (no tests weakened). **Production build: BLOCKED.** `next build --webpack` compiled but failed type validation on `src/app/api/chat/coach/route.ts` and `src/app/api/xi/webhook/route.ts`, which export non-route helpers (`coachChatOpen`, `signatureMatches`). Neither file was changed by V7 and I did not fix them. Build verification is needed from CI or a Vercel preview before merge approval.

## 12. Branch dependency
PR #376 is already merged into main (`0747165d`, tree identical to its branch head). The V7 branch has no remaining dependency on #376. Sequence: merge `origin/main` into the V7 branch (non-destructive), re-run checks, open a PR to main when approved.

## Remaining blockers
Production build verification; owner decision on Scores rate; production Coach AI availability; unverified marketing claims listed in section 2; missing 320/768/1024/1920 and other-page screenshots; cross-browser and physical-device testing.
