# RC1 release candidate report

Branch `design/shiftup-v7-clean`, from `98b77c8e`. Not merged, deployed, published or migrated. No expenditure. **ShiftUp is not described as production-ready: release blockers remain (section 17).** Implementation and verified behaviour are separated throughout: "implemented" means code and tests exist; "verified" means observed.

## 1. Implementation commits
`824f6d15` (decision register, Phase 10D status, production configuration report), `28afd800` (helper relocation), `6eb6b933` (notification tap, release docs, media provenance, native matrix), `13da8c81` (junior Wellness), `0f9363d8` (Scores corrections and local migration), `1a68c019` (accessibility corrections, build report), plus the commit containing this report and one test update.

## 2. Decision register
`OWNER_DECISION_REGISTER.md` (D1 to D13).

## 3. Production build
Implemented: `coachChatOpen` and `signatureMatches` moved unchanged to `src/lib/chat/coach-chat-flag.ts` and `src/lib/xi/webhook-signature.ts`. Verified: `next build --webpack` exit 0 on this final HEAD (local, dummy environment, mocked font response); `/dev-preview` and `/dev-preview/clubs` return 404 under `next start`; 0 source maps. Not verified: a Vercel build, Turbopack, production font file contents. See `PRODUCTION_BUILD_RESULTS.md`.

## 4 to 6. Scores corrections, exposure, migrations
`commercial/SCORES_COMMERCIAL_CORRECTION_REPORT.md`, `FINANCIAL_EXPOSURE_AND_RECONCILIATION.md`, `MIGRATIONS_AND_ROLLBACK.md`, `ROLLBACK_scores_standard_rate_100.sql`.
- Implemented: `SCORES_PER_GBP` = 100; cash-out quote returns gross, margin (20%) and net with existing floor rounding, disclosed in a Review step before Confirm; gift cards validate an explicit catalogue face value before any debit or order, and the Tango fallback is removed; "500 Scores = £1" and "never sold" wording corrected outside protected files; local migration `20261229000001_scores_standard_rate_100.sql` (restores Scores Pay and cash-out to the 100 standard, adds a service-role-only cash-out request table, rewrites no existing rows).
- **Financial effect to be aware of:** checkout Scores discounts are now worth five times as much per Score as under the old TypeScript 500 constant. Reward tiers, earning rates, joining bonuses, pack prices and charity or fee-offset defaults were not changed.
- Verified: migration applied cleanly on a throwaway local Postgres (501 Scores: gross 501p, margin 101p, net 400p); new unit tests for the rate, cash-out quote and gift-card validation (valid, missing, invalid, insufficient balance, duplicate, provider failure, thrown error).
- Not verified: production migration state, queued cash-out values (the wallet stores only an aggregate, so each queued cash-out needs owner review), a browser run of the Review and Confirm step, the legacy Tango route directly.
- Owner items: "500 Scores = £1" remains in protected `src/components/v6/*` and in the `companion.ts` AI prompt (left alone); a club pays £1.50 per 500 Scores while 500 Scores is now £5 face and £4 net at cash-out (pack economics unchanged; sustainability concern); charity and fee-offset SQL defaults say 500 per pound while TypeScript fallbacks say 100; the migration and code must ship together.

## 7 and 8. Junior Wellness
`safeguarding/JUNIOR_WELLNESS_ELIGIBILITY_MATRIX.md`, `SAFEGUARDING_VERIFICATION_RESULTS.md`. Implemented: one server-side eligibility module used by pages, actions and APIs, with web and native navigation derived from it; consent is required for every junior feature; check-in, recovery log and fitness programme for 14 to 17 with consent; mental skills, routine, recovery education and support open with consent; health-platform steps and free-text notes closed to all juniors; refusals are 403 with a plain message. The age-14 threshold is a fail-safe choice pending the safeguarding lead. Verified by unit tests with mocks only (adult, eligible junior, under 14, no consent, revoked consent, unauthorised, direct API); no authenticated run. Open: public copy in protected `v6/pages-logic.ts:40` still says Wellness is never shown on junior accounts (proposed replacement wording in the matrix); `adult: true` commercial routes (charity, fee offset) still have no route-level age check.

## 9. Accessibility
`ACCESSIBILITY_CORRECTION_REPORT.md`. Implemented: CV field names, keyboard-reachable scroll regions, contrast and 12 px text raised, Academy progress bar named, gift-card list markup, 44 px targets, focus ring. Verified: axe-core in Chromium on 12 public pages at 390 and 1280 px, zero violations. Not verified: authenticated screens, Firefox, WebKit, devices, screen readers. No compliance claim.

## 10 and 11. Native configuration, notification, matrix
`native/NATIVE_CONFIGURATION_AND_NOTIFICATION_REPORT.md`, `native/NATIVE_VERIFICATION_MATRIX.md` (31 rows, all results blank). Version 1.1.0 and Community on in `eas.json` are deliberate (`076abd11`, `c3c5f2a2`); `RELEASE.md` and `PARITY.md` updated. Notification tap: a pure validator routes only to `/community/notifications` when signed in, Community is on and the account is not locked; no payload value is used in a path. Verified by 12 new unit tests and native `tsc` only. **No foreground, background or cold-start tap was tested on any device. No simulator, emulator or physical device was available, so native behaviour (including Junior pull-to-refresh and Android keyboard navigation) remains unverified.**

## 12. Authenticated verification
Not run: no non-production Supabase environment is reachable from this workspace. `../phase-11/verification/AUTHENTICATED_TEST_MATRIX.md` holds the expected results and owner-run steps; add the Wellness and cash-out cases from the reports above.

## 13. Production configuration
`PRODUCTION_CONFIGURATION_REPORT.md` (read-only Vercel listing, secrets not read). Findings: `NETLAB_GVHMR_ENABLED` and a non-empty `NETLAB_GVHMR_USER_IDS` exist in production but are encrypted, so their values are unverified (owner to confirm the flag is off and the list is intended); `NETLAB_GVHMR_DIR` is absent; web `COMMUNITY_ENABLED` is true; Vercel's `EXPO_PUBLIC_COMMUNITY_ENABLED` is false but does not drive the native build; Stripe and Square are both configured; Scores migration state, build logs and other flags unverified.

## 14. Media provenance
`MEDIA_PROVENANCE_REGISTER.md`. The five Net Lab stills are renders of ShiftUp's own procedural scene (no people, no third-party imagery) but the render script and date are not recorded: unverified record. Brand icons and logo files are ShiftUp's own brand-kit artwork. Nothing was approved as third-party licensed and nothing was replaced. Owner to confirm how the stills were rendered and who authored the brand kit.

## 15. Phase 10D
`PHASE_10D_STATUS.md`. Stopped before processing. Blockers: licence conditions (ten items) not recorded or supplied; no consented 12-clip set identified. No footage processed, nothing run, no outputs created.

## 16. Complete regression (final HEAD)
Web `tsc` clean; native `tsc` clean; ESLint clean; emoji lint clean (2,066 files); stack lint clean (2,298 files); full Jest 259 suites passed, 2 skipped; 2,840 tests passed, 2 skipped, 2,842 total, no failures; `next build --webpack` exit 0; dev-preview 404 on the built server; 0 source maps; `git diff db66339c HEAD -- src/components/v6` empty (homepage animations unchanged); no model or checkpoint files tracked. No native unit-test runner exists beyond the `expo*` source tests inside Jest (all pass). Accessibility re-check: Chromium axe, public pages only.
Existing tests changed, all because an owner decision made the old expectation obsolete (none weakened to pass): `payments-pricing.test.ts` and `phase11-commercial-characterisation.test.ts` (rate 500 to 100); `hubs.test.ts`, `expo.hubs-parity.test.ts`, `launch.nav.test.ts` and `home.player-redesign.test.ts` (junior tab list now includes Wellness; Community still absent for juniors); `account.lock-actions.test.ts` and `wellness.api.test.ts` (mock the new eligibility gate so they still test the lock and service calls). New tests cover the rate, cash-out quote, gift-card validation, Wellness eligibility and notification routing.

## 17. Release-blocker register (updated)
Release blockers:
- B1. Production migration state and queued cash-outs: apply `20261229000001` only after read-only reconciliation; each queued cash-out needs owner review. Code and migration ship together.
- B2. Native and authenticated verification not performed (iOS, Android, notification taps, Junior pull-to-refresh, role permissions, consent, cash-out Review step).
- B3. Production configuration unverified: GVHMR flag value and user-ID list, Community and safeguarding configuration, payment mode per flow.
- B4. Stale "500 Scores = £1" and "never shown on junior accounts" copy in protected `v6` files and the AI companion prompt (needs approval to edit protected files or the AI prompt).
- B5. Safeguarding lead sign-off on the age-14 Wellness threshold and Community safeguarding (moderation staffing, store age rating).
Requires owner decision: club pack economics against the 100 standard; charity and fee-offset SQL versus TypeScript defaults; `adult: true` commercial route checks; protected-file copy edits; media provenance confirmation; licence conditions and consented clips for 10D.
Deferred: remaining ad-hoc native text styles to Inter tokens; unused-component clean-up; legacy routes; hydration warning.
Verified complete: production build; dev-preview exclusion in the built output; helper relocation; zero emoji; homepage animation files unchanged; version 1.1.0 and Community configuration history.

## 18. Final visual evidence
Phase 11 and earlier archives stand; RC1 made no broad redesign. Native images remain RN-web only.

## 19. Proposed deployment sequence (not started)
1. Owner runs the read-only reconciliation queries; resolve queued cash-outs and B4 copy. 2. Owner-run native verification on the iMac and the authenticated matrix on a non-production project. 3. Safeguarding lead confirms Wellness and Community. 4. Verify production flags (GVHMR off). 5. Apply the migration and deploy code together in a low-traffic window, behind a promotable previous deployment. 6. Run the post-deploy reconciliation checks. 7. Native: only after verification, owner-run build and submission outside this workspace.

## 20. Recovery and rollback
Keep the previous Vercel deployment promotable for instant rollback. Database: take a backup point before the migration; rollback script `commercial/ROLLBACK_scores_standard_rate_100.sql` restores the previous functions (it does not touch rows); pre and post row counts and sums must match. Code: each stream is an isolated commit and can be reverted separately. Notification tap and Wellness gating can be reverted without data changes. No historical financial record was changed.
