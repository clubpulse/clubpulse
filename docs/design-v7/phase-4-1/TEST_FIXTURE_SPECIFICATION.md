# Test fixture specification

All data is synthetic. Addresses end `@example.test`. The club is "Test Park Cricket Club" (id `7e570000-0000-4000-8000-000000000001`). Defined in `test-env/seed/scenarios.sql`; accounts are created by `scripts/test-env/seed.mjs`.

| Account | Age and consent | Data | Used to test |
|---|---|---|---|
| adult.new | Adult | Nothing saved | First-analysis guidance; no invented numbers; empty states |
| adult.established | Adult | 40 saved analyses, 10 technique sessions (one metric is `armStraightness`), 3 bookings (confirmed, pending, completed) | True total (40) versus recent window (30); session links; Schedule; trends and comparison |
| adult.paid-off | Adult | As adult.new | Entitlement notices (plan is decided by the app's rules; the seed sets none) |
| junior.consented | Under 18, parent linked, consent granted | Club mark junior | Wellness and Coach AI denied; Analysis, Academy allowed |
| junior.pending | Under 18, no parent, no consent | Club mark junior | Lock behaviour with flag on; feature denial regardless |
| junior.unknown-age | No date of birth, no club mark | None | Unknown age is not eligible for Wellness or Coach AI |
| coach | Adult, coach role | Listing `7e570000-0000-4000-8000-0000000000a1` (type bowling), the 3 bookings | Coach review, bookings |
| parent | Adult, parent role | Linked to junior.consented | Consent flow |

Snapshot after seeding: `40|10|3|7|1|8` (analyses, technique sessions, bookings, club members, listings, profiles). Pending and failed analyses are not stored (no status column); test through request interception.

Constraints learned: coaching types are batting, bowling, fielding, wicketkeeping, fitness, allround, mental; booking status is pending, confirmed, completed, cancelled, no_show.
