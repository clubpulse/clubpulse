# Phase 11C: Functional correction proposals

Status: PROPOSALS ONLY. No source was changed. Each item is isolated, separately approvable and has a regression test design. Visual and functional are distinguished.

## A1. Silent club form failures (functional)
- Files: `IncidentList.tsx:59-72` (PATCH `/api/club/safeguarding`, response unread, then `reload()`); `ShiftScheduler.tsx:69` and `:81-84`; `ChildrenList.tsx:38`; `StripeConnectCard.tsx:32,47` and `SubscriptionCard.tsx:38,57` (`console.error` only; `SubscriptionCard` is not rendered today).
- Fix: check `res.ok`, show an inline `role="alert"` message, reload only on success. Safeguarding incident status is the priority.
- Test: render with a mocked failing fetch and assert the alert text and no reload.
- Risk: low. Approval: owner.

## A2. Failed DOB confirmation shown as success (functional)
- File: `DobConfirmList.tsx`. One `msg` state renders `<p className="p9c-status" data-kind="ok" role="status">` for both outcomes; failure sets `r.error ?? 'Could not confirm.'` into the same element.
- Fix: separate `error` and `message` state; error uses `data-kind="error"` and `role="alert"`.
- Test: mock failure and assert `data-kind="error"` and the absence of `data-kind="ok"`.
- Risk: low; safeguarding relevant (age verification). Approval: owner.

## A3. Browser dialogs (visual and functional)
- `window.confirm`: `JoinManager.tsx:17`, `ChildrenList.tsx:114`, `PlanOptions.tsx:55`, `ShiftScheduler.tsx:81`, `AdminFinanceTable.tsx:26`, `DeleteMilestoneButton.tsx:14`, `community/ui.tsx:21`, `platform-admin/ActionButton.tsx:14`.
- `window.prompt`: `community/ui.tsx:30` (Report a concern reason; safeguarding relevant), `SeasonWrapClient.tsx:100`, `DebutCard.tsx:20`, `LiveScorecard.tsx:98`, `ClipCard.tsx:54`.
- Concern: dialogs inside the native WebView were not verified on a device and may be suppressed, which would make the confirmation silently never run.
- Fix: one accessible `ConfirmDialog` and `PromptDialog`; start with Report a concern and payment actions.
- Test: component tests per call site; native verification stays owner-run.
- Risk: medium (touches many call sites). Approval: owner.

## A4. Notification tap navigation (functional)
Cross-reference the Stream B native documentation; the commented-out handler is covered there and is not duplicated here. Proposal: enable only after owner approval and after a deep-link allow-list test.

## B1. Unused components (deferred enhancement)
30 candidates have no importer (list in the Phase 11C report appendix). Several carry stale copy (Square wording, 100-rate figures, "never sold"). Proposal: delete in one commit after a second import scan including dynamic imports. Do not delete in this phase. No behavioural change.

## B2. Legacy routes (deferred)
`next.config.ts` redirects: `/features/players` goes to `/for-players`, which in turn redirects to `/roles/players`; `/for-clubs` goes to `/pricing?tab=clubs`. This produces two-hop permanent redirects for `/features/players`. Proposal: point the first redirect at the final destination. Low risk; verify no inbound analytics depend on it.

## B3. Hydration warning (functional, unverified)
Reported during Net Lab diagrams preview in Phase 06. Not reproduced in this stream. Proposal: reproduce in a development build with the warning text captured, then fix the specific mismatch (typically a locale or time value). No fix without reproduction.

## B4. State handling (functional, from Stream B)
- `coach/[id]` shows a spinner when `id` is missing and a failed fetch reads "Coach not found".
- Qualification date is free text.
- Club approvals offer Decline only for `join_club`.
- Player report matches error text by regex.
- "Post a shift" routes to `/post-shift` regardless of the `VOLUNTEERS` flag.
- PlayersProgress failed versus empty state changed in Phase 09.
Each needs its own small correction and test; propose in the order: failed-versus-missing for coach, then shift flag gating, then the rest. Native files are owned by Stream B and are not edited here.

## Order and approval
A2, A1, A3 (Report a concern first), then B2, then B4, then B1. Each is a separate commit with its test. Nothing here changes pricing, Scores, entitlements, flags, permissions or consent logic.
