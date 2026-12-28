# Coach discovery and bookings audit

Audit only. Sources: `app/(dashboard)/coaching/page.tsx`, `coaches/[id]/page.tsx`, `components/coach/BookCoach.tsx`, `lib/actions/coaching.ts`, `lib/payments/checkout.ts`.

## Journey

Browse (`/coaching?tab=browse`, filter chips by session type) to a listing; coach profile `/coaches/[id]` shows "DBS verified", name, bio and a booking panel; My Bookings (`?tab=my-bookings`, count in the tab label) with Upcoming (pending, confirmed) and Past (completed, cancelled); a Coach Dashboard tab appears for coaches. Rating at `/coaching/rate/[id]`; groups at `/small-group`.

## Verified

- Only coaches with a valid DBS (`coachHasValidDbs`) have a bookable profile; others return not found. Profile must be visible (`is_visible`).
- Pricing sheets: "Analysis review" ("An asynchronous review of your clip or 3D replay, with one clear coaching cue...") and "1-to-1 coaching" ("A private coaching session with this coach."). Prices from `coach_pricing_sheets` in pence.
- Juniors cannot book (`canBook={!lock.junior && user.id !== id}`) and cannot pay with Scores (`canUseScores={!lock.junior}`). Coaches cannot book themselves.
- Booking status labels: "Confirmed" and "Awaiting confirmation" (green and grey), past "completed" (green) and cancelled (red).
- Empty state: "You have no bookings yet. Browse sessions to get started." Intro: "Book 1-on-1 or group sessions with qualified coaches".

## Findings

| ID | Sev | Finding |
|---|---|---|
| P4-64 | P1 | "Qualified coaches" in the intro: only DBS verification is enforced in code; qualifications are not checked on this path. Use "DBS-verified coaches" unless qualification checks are confirmed. |
| P4-07 | P1 | "clip or 3D replay" in the analysis review description and "Clip or 3D review" payment product name rely on 3D. Align with the 3D claim decision. |
| P4-65 | P1 | A coach's review of a player's clip implies the clip is shared with the coach. How access is granted, time limited, and revoked is not shown to the player. Privacy copy needed; not verified in source. |
| P4-66 | P2 | Tabs and chips are full page links (`<a href>`), not client navigation. |
| P4-67 | P2 | "Awaiting confirmation" does not say who confirms or by when. |
| P4-68 | P2 | Refund and cancellation terms are not shown on the booking list; see `/refunds`. |
| P4-19 | P1 | Coach and parent plans are purchasable without the player switch (cross-reference COMMERCIAL_READINESS_REGISTER). |

Payments go through Square checkout (`startCheckout`). Not exercised.
