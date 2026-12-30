# Functional concern register (Phase 10)

Presentation concerns are kept apart from functional defects. **Nothing in this register was fixed.** Each item needs an owner decision before any change, and none of these changes was made as part of the Phase 10 presentation work. Line numbers are from `design/shiftup-v7-clean` at `af08a314` (before Phase 10C edits). "Pre-existing" means confirmed present in the code before the Phase 09 and 10 restyles.

Severity scale: High (can mislead a user about a safeguarding, financial or data outcome), Medium (silent failure or confusing feedback), Low (cosmetic or hygiene).

## A. Functional defects (behaviour, not styling)

### A1. Silent failures in club actions
- **Files and evidence.**
  - `src/components/club/IncidentList.tsx:62-71` `handleStatusUpdate`: the `PATCH /api/club/safeguarding` response is not read. A refused or failed update reloads the list with no message.
  - `src/components/club/ShiftScheduler.tsx:69-74` `handleSignupAction` and `:84-85` shift delete: the PATCH and DELETE responses are not read; no message on failure.
  - `src/components/club/ChildrenList.tsx:36-45` `handleVerifyLink`: the PATCH response is not read and the page reloads regardless.
  - `src/components/club/StripeConnectCard.tsx:31-33,46-48` and `SubscriptionCard.tsx:37-39,56-58`: failures go to `console.error` only; the person sees nothing.
  - Contrast: `ClubProfileForm.tsx:54-60`, `CoachList.tsx:31-42`, `JoinWithCode.tsx:15-16` and `JoinManager.tsx:21-22,57` do report failures.
- **Severity.** Medium to High (the incident status is a safeguarding record).
- **Pre-existing.** Yes; the Phase 09C restyle changed classes only.
- **Fixed.** No.
- **Proposed fix.** Read `res.ok`, show an `role="alert"` message, and keep the row in its previous state on failure.
- **Owner decision.** Approve a functional fix (separate from the presentation phases).

### A2. Failed date-of-birth confirmation is shown as success
- **File.** `src/components/club/DobConfirmList.tsx`, in the confirm handler (`if (r.success) ... else setMsg(r.error ?? 'Could not confirm.')`) and the `msg` paragraph (`data-kind="ok"`, `role="status"`).
- **Evidence.** A single `msg` state holds both outcomes and is rendered with the success style. Before Phase 09C the same message was rendered in the success colour (`color: '#00C853'`, seen in `git show 9160b2b7^`), so this predates the restyle. The row is correctly kept on failure; only the styling and the live-region role are wrong.
- **Severity.** Medium: an admin could read a refusal as a confirmation of an age.
- **Fixed.** No.
- **Proposed fix.** Track `{ ok, text }` as `JoinWithCode` does; use `data-kind="err"` and `role="alert"` on failure.
- **Owner decision.** Approve; safeguarding-adjacent, so recommend yes.

### A3. Browser confirmation and prompt dialogs
- **Evidence (non-test code).**
  - `window.confirm`: `src/components/club/JoinManager.tsx:17` (new join code), `ChildrenList.tsx:118` (unlink account), `PlanOptions.tsx:53` (cancel plan), `ShiftScheduler.tsx:81`, `src/app/(admin)/admin/club/finance/AdminFinanceTable.tsx:26` (delete entry), `src/components/club-bible/DeleteMilestoneButton.tsx:14`, `src/components/community/ui.tsx:21`, `src/components/platform-admin/ActionButton.tsx:14`.
  - `window.prompt`: `src/components/community/ui.tsx:30` (Report a concern reason), `LiveScorecard.tsx:98`, `SeasonWrapClient.tsx:100`, `DebutCard.tsx:20`, `ClipCard.tsx:54` (copy-link fallbacks).
- **Concern.** Browser dialogs are unstyled, block automated review and screen capture, and in-app WebViews may suppress them (native hand-off, see Phase 10 native review). They guard destructive actions, so replacing them is a behaviour change.
- **Severity.** Low to Medium.
- **Fixed.** No. They are why some interaction recordings leave destructive buttons unclicked.
- **Proposed fix.** An accessible in-page confirm dialog with the same wording.
- **Owner decision.** Approve a shared confirm component.

### A4. Wellness reachable for under-18s by direct route (policy)
Cross-reference: `COMMERCIAL_RELEASE_BLOCKER_REGISTER.md` item 9. Navigation hides Wellness for juniors; no age check was found on `src/app/(dashboard)/wellness/page.tsx` or `src/app/api/wellness/readiness/route.ts`. Severity High (safeguarding). Not fixed. Owner and safeguarding lead to decide.

### A5. Commercial inconsistencies
Cross-reference: `COMMERCIAL_RELEASE_BLOCKER_REGISTER.md` items 1 to 8 and 10 (two Scores rates, gift-card fallback, charity fallbacks, packs versus "never sold", cash-out disclosure, joining bonus, Stripe and Square wording, annual wording, hard-coded 500). Not fixed.

## B. Hygiene and code health

### B1. Unused components
- `src/components/companion/ChatMessage.tsx`: no importer found (the name `ChatMessage` otherwise appears only as a type in `src/lib/ai/companion.ts:9`).
- `src/components/dashboard/CoachingInsightsCard.tsx`: no importer found; superseded in Phase 09A by `CoachingInsightsView`.
- Method: `grep -rn` for the import path and component name across `src`. The scan was not exhaustive across all 400-plus components.
- **Severity.** Low. **Fixed.** No. **Proposed fix.** Remove after owner confirms. **Owner decision.** Approve removal.

### B2. Legacy routes with unreachable pages
- `next.config.ts` redirects (for example `/for-players` to `/roles/players` at `:69`, `/players/*` to `/pillars/*` at `:65-68`, `/features/*` to `/for-clubs` or `/` at `:55-60`) while page files such as `src/app/for-players/page.tsx` and `src/app/features/scores/page.tsx` still exist. Their copy (including "never sold" and "500 Scores equal £1") cannot be reached on the live site.
- Redirect chains also exist (`/features/players` to `/for-players` to `/roles/players`).
- **Severity.** Low. **Fixed.** No. **Proposed fix.** Point redirects at final destinations and archive dead pages. **Owner decision.** Approve.

### B3. Hydration warnings
- **Dev-origin block (environmental, not a defect).** Loading the dev server through `127.0.0.1` makes Next block client hydration (dev-origin check) and logs script errors ("Invalid or unexpected token" in some capture reports). Use `localhost`. Phase 09B and 09C capture notes record this. Not a production issue.
- **Real warnings recorded earlier.** A React hydration warning in the Net Lab diagrams preview, identical in the baseline (`docs/design-v7-clean/phase-06/PHASE_06_REPORT.md:44`, `phase-06b/PHASE_06B_REPORT.md:34`). Not investigated further in Phase 10C and not fixed.
- **Severity.** Low to Medium. **Owner decision.** Approve an investigation.

### B4. Em-dashes in shared copy
`OFFERS_EMPTY_NOTE` in `src/lib/rewards/v1.ts` and `expo/lib/rewardsV1.ts:44`, the public CV metadata description, and seeded pack descriptions in a migration contain em-dashes, against the house style for UI copy. Shared copy files were not edited. **Severity.** Low.

## C. Verification gaps

### C1. No authenticated verification
Every screen in Phase 09 and Phase 10C was rendered from pure presentation components with labelled synthetic fixtures. No signed-in session, real data, role switch, payment flow, webhook or server action was exercised. Whole authenticated pages, checkout, booking submission, offer unlock confirmation and redemption were not rendered. Chrome headless only; no physical device, Firefox, WebKit or screen reader; no accessibility claim is made. **Severity.** Medium for release. **Fixed.** Not fixable without credentials and a safe test environment. **Owner decision.** Provide a demo-account test plan on a preview deployment, as `expo/RELEASE.md` already requires for native builds.

### C2. Production feature-flag state unverified
Repository defaults are not evidence of production state. `UNDER_18_LOCK_ENABLED`, `LAUNCH_SCORES_ENABLED`, `COMMUNITY_ENABLED`, `NETLAB_GVHMR_ENABLED` and the Net Lab stored-pace flag remain outstanding until independently confirmed. Not checked here (no production access).

## D. Presentation concerns (for contrast; handled in Phase 09 and 10C)

| Concern | Where | Status |
| --- | --- | --- |
| Inline-styled legacy screens | Gift cards, kit discounts, merchant wallet, Scores Pay, plan, club lists | Restyled in Phase 10C where listed in the Phase 10C report; remaining screens named there |
| Light-theme pages on a navy product | `merchant-wallet`, `scores-pay` (white and grey surfaces) | See the Phase 10C report |
| Shared em-dash and copy | B4 | Left as found |

## Phase 11C verification notes

Recorded 2026-12-28. Detail in `docs/design-v7-clean/phase-11/functional/FUNCTIONAL_CORRECTION_PROPOSALS.md` and `docs/design-v7-clean/phase-11/safeguarding/SAFEGUARDING_ELIGIBILITY_DECISION.md`.

- A1, A2 confirmed at current line numbers. A2 uses one `role="status"` element with `data-kind="ok"` for failure.
- Dialogs: eight `window.confirm` and five `window.prompt` call sites; WebView behaviour unverified.
- Junior Wellness is contradictory across hub tabs (hidden), web sidebar (shown) and routes and APIs (reachable when consented).
- `adult: true` menu items are hidden from juniors only in the menu; routes use `requireUser()` only.
- `/features/players` redirects through two permanent hops.
