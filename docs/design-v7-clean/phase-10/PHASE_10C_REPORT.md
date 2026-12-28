# Phase 10C: remaining Phase 09 web closure (partial)

Presentation only. No handler, fetch, price, fee, conversion, entitlement or permission change. Shared styling lives in `src/components/phase10c/p10c.css` (scoped `.p10c`).

## Restyled and committed
| Surface | File | Notes |
|---|---|---|
| PlanNeeded | `src/components/plan/PlanNeeded.tsx` | Same copy, same `/plan` link |
| PlanOptions | `src/components/plan/PlanOptions.tsx` | Prices, OrderBreakdown, promo, legal copy and `window.confirm` unchanged |
| ScoresPacksPanel | `src/components/club/ScoresPacksPanel.tsx` | Literal `/500` face value kept (see commercial register item 10) |
| CoachList | `src/components/club/CoachList.tsx` | Approve/Reject/Remove PATCH unchanged; tick/cross glyphs removed from labels |
| ChildrenList | `src/components/club/ChildrenList.tsx` | Link/verify/unlink handlers unchanged; arrow glyphs replaced by Show/Hide text |
| CoachDashboard | `src/components/coaching/CoachDashboard.tsx` | Accept/decline/complete actions unchanged |
| CreateListingForm | `src/components/coaching/CreateListingForm.tsx` | Fields, validation and `createListing` unchanged |
| Kit discounts page | `src/app/(dashboard)/kit-discounts/page.tsx` | Data loading and copy unchanged |
| Scores Pay | `src/app/(dashboard)/scores-pay/page.tsx` | Still uses `scoresToPence` (100 per £1); QR stays on a light plate for scanning |

## Not done in this stream
Gift cards page, Merchant wallet page, OfferCard, OfferUnlockSheet, RedemptionModal, My bookings tab (and RateSessionForm), shared CV editor inputs (CVEditForm), remaining membership states, JoinManager capture/verification. These are still in their pre-Phase-10 styling.

## Evidence
No dev-preview fixtures were registered (`SCREENS_10C` is empty) and no six-width captures or recordings were taken for these restyles. No before/after images exist for Phase 10C. Checks run on the files above: `tsc --noEmit` clean, ESLint clean on the changed files, `lint:emoji` clean (1,980 files). Jest was not run by this stream. Nothing was verified in a browser, on a physical device, with a screen reader, or with authenticated sessions.
