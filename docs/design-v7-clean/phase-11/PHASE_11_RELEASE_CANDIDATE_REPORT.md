# Phase 11 release candidate report

Branch `design/shiftup-v7-clean`, from `3c780950`. Not merged, deployed or published. No expenditure. **The product is not described as production-ready: release blockers remain (section 18).**

## 1. Implementation commits
Phase 11A web: `27fbd9d1`, `1e1de799`, `21762d9d`, `1df1cf6d`. 11B native: `a1af1301`, `43a77cf4`. 11C proposals: `b827f64e`. 11D verification docs: `50445879`. This report and inventory: the commit that follows. Earlier phases: see each phase report and `phase-10/PHASE_10_REPORT.md`.

## 2 to 4. Design system, screen inventory, final visual review
`V7_DESIGN_SYSTEM.md`, `SCREEN_INVENTORY.md` (224 web pages, 108 native route files). Web changes: prose em-dashes removed from system-authored copy (67 files); 9 to 11 px secondary text raised to 12 px (125 files); stronger form-field borders; kit Redeem button text contrast fixed; JoinManager failures now show as errors with `role="alert"` (presentation only); grey on dark text in the CV form and public CV raised. Native: Inter loaded beside Barlow Condensed, full-screen loading states moved to `StateNotice`, sub-12 pt text raised, four touch targets raised to 44. Evidence: `web/` (kit discounts, JoinManager, offer unlock and redemption states at six widths, homepage before and after identical at 390 and 1440), earlier phase archives. Not verified: any visual approval, Firefox, WebKit, physical devices.

## 5. Native verification
Still none on iOS or Android: no simulator, emulator or device here. Phase 10 and earlier native images are RN-web preview and are labelled as such. `native/NATIVE_VERIFICATION_GUIDE.md` is the owner-run iMac guide (local `expo run:ios` and `run:android`, no `eas`, no paid services, 24-row result matrix left blank). Inter: `@expo-google-fonts/inter` 0.4.3 (OFL, free); one line in `package.json`, seven in the lockfile; startup now releases if font loading fails.

## 6. Authenticated results
None run. Blocker: this workspace has Postgres but no Supabase Auth, PostgREST, CLI or Docker daemon. `verification/AUTHENTICATED_TEST_MATRIX.md` gives expected results from code and owner-run instructions for a non-production project with synthetic accounts.

## 7 and 8. Accessibility and cross-browser
Chromium only (150 preview screens, 16 public pages): no horizontal overflow at six widths; keyboard focus visible on samples; reduced motion stops Web Animations. Open findings (not fixed in 11): three unnamed CV `select` elements (high); 13 screens with keyboard-unreachable scroll regions; step numerals on `/safeguarding` and `/about` at 2.58:1 and 3.48:1; 12 px secondary text near 4:1; unnamed Academy progressbar; academy "Batting" label 4.23:1; invalid gift-card list markup; some small mobile targets. Firefox, WebKit, Mobile Safari, Android Chrome, VoiceOver and TalkBack were not tested. No compliance claim is made.

## 9 to 11. Registers and decision documents
Commercial: `../phase-10/COMMERCIAL_RELEASE_BLOCKER_REGISTER.md` with `commercial/COMMERCIAL_CORRECTION_PLAN.md` (11 paths; nothing implemented). Functional: `../phase-10/FUNCTIONAL_CONCERN_REGISTER.md` with `functional/FUNCTIONAL_CORRECTION_PROPOSALS.md`, `native/NOTIFICATION_TAP_PROPOSAL.md`. Safeguarding: `safeguarding/SAFEGUARDING_ELIGIBILITY_DECISION.md`. Release configuration: `native/RELEASE_CONFIGURATION_INVESTIGATION.md` (1.1.0 is the deliberate value, `RELEASE.md` is stale; Community was switched on in `eas.json` on purpose while `RELEASE.md` and `PARITY.md` still say off; nothing changed).

## 12 and 13. Technical and media asset register; production configuration
`../MEDIA_ASSET_REGISTER.md` (Phase 11 note: five Net Lab stills and the brand icons have no recorded provenance; owner to confirm). `verification/PRODUCTION_CONFIGURATION_CHECKLIST.md`: every production value Unverified (no production access used). Dev-preview exclusion verified only in a throwaway patched build: `/dev-preview` returns 404.

## 14. Regression (this HEAD, before this report commit)
Web `tsc` clean; native `tsc` clean; ESLint clean; emoji lint clean (2,035 files); stack lint clean (2,267 files); full Jest 253 suites passed, 2 skipped; 2,785 tests passed, 2 skipped; no failures. No visual test expectation was changed in Phase 11 (the only test change is the new three-test characterisation file). Native unit tests: none exist. Homepage animation files: `git diff db66339c HEAD -- src/components/v6` empty. No model files tracked. **`next build` fails at the type-check step** (see release blocker R1); `tsc --noEmit` and Jest do not catch it.

## 15 and 16. Evidence and recordings
`web/` and `native/` (this phase); `../phase-10/{native-evidence,web-closure}`; earlier `phase-NN/{before,after,recordings}`. Six-width web standard retained. Native evidence is RN-web only.

## 17 to 19. Outstanding items, classified
Release blockers:
- R1. `next build` fails: `src/app/api/chat/coach/route.ts` exports `coachChatOpen` and `src/app/api/xi/webhook/route.ts` exports `signatureMatches`. Both files are unchanged by this branch and the exports are on `origin/main`, so this predates V7. Check the live Vercel build log first. A fix (move helpers to `src/lib`, update `xi.webhook.test.ts`) is a functional change needing approval.
- R2. Three Scores rates coexist (SQL 500, TypeScript and UI 100, Rewards V1 about 100); queued cash-outs store no GBP amount; production migration state unverified.
- R3. Junior Wellness: hidden in hub tabs, shown in the web sidebar, reachable by route and API for consented juniors; public copy contradicts the sidebar; `adult: true` routes have no age check on the route.
- R4. No iOS, Android or authenticated verification has been performed.
- R5. Production configuration entirely unverified (GVHMR flags, Community, payments).
Requires owner decision: standard 500 Scores = £1 and gift-card tiers; charity and fee-offset defaults; club Scores packs versus "never sold"; cash-out disclosure; joining bonus; payment-provider and annual wording; Community flag and version number; notification-tap handler; junior Wellness policy; Phase 10D approval and licence conditions; media provenance (Net Lab stills, brand icons); fixes for the accessibility findings.
Deferred enhancement: moving remaining ad-hoc native text styles to Inter tokens; removing about 30 unused component candidates (re-scan first); legacy route clean-up; hydration warning investigation; reduced-motion on the parked scratch-cards reveal.
Verified complete: homepage animation protection; zero emoji; no prose em-dashes in touched system copy; Inter installed with fallback; dev-preview excluded in the throwaway build; no model or checkpoint files tracked; no horizontal overflow at six widths on the sampled screens.

## Proposed release sequence (not started)
1. Confirm R1 against the live Vercel build; owner decisions on commercial and safeguarding items. 2. Owner-run native verification on iMac using the guide. 3. Run the authenticated matrix on a non-production project. 4. Apply approved correction plans in isolated commits with tests. 5. Re-run full regression and `next build`. 6. Verify production configuration read-only. 7. Owner approval, then merge and deploy.

## Rollback and recovery
All Phase 02 to 11 work is on `design/shiftup-v7-clean`; production is untouched. Before any merge, tag the current production deployment and keep it promotable in Vercel (instant rollback). Use isolated commits so each can be reverted. Commercial and migration changes need a database backup point, and Scores corrections need a reconciliation query written and reviewed before running. No migration was applied.
