# Phase 10C: remaining Phase 09 web closure

Presentation only. No handler, fetch, price, fee, constant, conversion, permission or entitlement was changed. Shared styling: `src/components/phase10c/p10c.css` (scoped `.p10c`). Commercial inconsistencies are recorded in `../COMMERCIAL_RELEASE_BLOCKER_REGISTER.md` and `../FUNCTIONAL_CONCERN_REGISTER.md`, not fixed in copy.

## Surfaces done
PlanNeeded, PlanOptions, `/plan` membership states (confirming, active, past due, cancelled, junior, not yet open; new `PlanStatusPanel`), ScoresPacksPanel, CoachList, ChildrenList, CoachDashboard, CreateListingForm, My bookings tab (extracted to pure `BookingsView`) and RateSessionForm, gift cards page, merchant wallet page, Scores Pay, kit discounts page, OfferCard (offer tiles), OfferUnlockSheet, RedemptionModal, shared CV editor inputs (CVEditForm label, select and textarea). JoinManager (08C, `p8c-*`) was checked: consistent in structure and not changed.

Notes: tick, cross and arrow glyphs and decorative Glyph emoji were removed from restyled markup. Gift-card rows became buttons (disabled when unaffordable, same condition as before). Scores Pay keeps the QR on a light plate for scanning. Offer tiles and the unlock sheet were restyled with inline style constants only; the global `.offer-tile` / `.app-sheet` CSS in `app-v6.css` was not touched.

## Not restyled, and why
- Kit discounts page: restyled, but it is an async server page behind `requireUser`, so it cannot be rendered in the preview. It has no capture; only tsc and ESLint cover it. KitRewardCard and RedemptionHistory were not touched.
- `ui/Input` and `ui/Button` (shared across the whole app) and the shared `Modal` were left alone; only their use inside the listed surfaces changed. CV text inputs still use `ui/Input`.
- CVEditForm season table and card chrome were not restyled.
- Left unchanged on purpose: `window.confirm` dialogs (ManagePlanButton, ChildrenList unlink), `console.error`-only failures, the `/500` literal and 500-per-£1 wording in PlanOptions and ScoresPacksPanel versus 100 per £1 in Scores Pay and merchant wallet, "No kit deals ... — check back soon" copy (em-dash), "Queued ... — £" message. All are in the registers.

## Evidence (`before/`, `after/`, `recordings/`)
- 29 screen/state sets x 6 widths (320, 390, 768, 1024, 1440, 1920) = 174 captures each in `before/` and `after/`, JPEG, full page, plus `report.json` per set (overflow, console errors, 390 nav clearance). Total 348 images.
- States: populated for all; empty for packs, bookings, gift cards (shows the loading note, which is the page's empty state), coach sessions, club coaches, consent list; unavailable for merchant wallet and coach sessions (API mocked to 500); loading only where the page shows it (gift cards empty).
- Recordings (after only, 4): create-listing form open/fill/cancel at 1440; offer sheet close/reopen at 390; gift card browse, confirm, voucher at 390; Scores Pay amount and QR at 390. No before recordings.
- Results: 0 horizontal overflow in both sets. Console errors: before 0 sets, after 1 (`merchant-wallet-unavailable-320`, "Invalid or unexpected token"); a re-run of that set gave no errors at any width, so it looks like a dev-server compile race, not reproduced.
- Baseline: worktree at `af08a314` (removed afterwards). Baseline cannot render `BookingsView` or `PlanStatusPanel`, so the baseline preview uses markup copied verbatim from the old coaching and plan pages; those two before-sets are replicas of the old markup, not the old components. All other before-sets are the real old components.
- Fixtures are synthetic and labelled on screen. Client components that fetch were real; the capture script answered their routes with synthetic JSON (Playwright route mocks).
- Nav clearance at 390: the first (baseline) pass used a flawed measure (counted container padding) and flagged 11 sets, so baseline clearance values in `before/report.json` should be ignored. The corrected measure was used for `after/`: all in-flow pages clear the bottom nav; the three offer-sheet sets report "not clear" because the sheet is a fixed overlay that intentionally sits above the nav. No baseline re-run was done.
- Full-page screenshots show the fixed bottom nav and the dev-preview banner inside the page; that is a capture artefact.

## Unrenderable or missing
- Kit discounts page (server, auth). Create-listing modal is only visible in the recording, not in static captures. Redeem modal and unlock-sheet submit states (processing, error) were not captured. No JoinManager capture in this stream. No before recordings.

## Checks
tsc --noEmit clean; ESLint clean on changed files; `lint:emoji` clean (run earlier in this stream); Jest not run by this stream. Not verified: physical devices, Firefox or WebKit, screen reader, authenticated sessions, production data. No accessibility or visual approval is claimed.
