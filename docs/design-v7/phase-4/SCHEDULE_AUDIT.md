# Schedule audit

Audit only. Source: `PlayerSchedule` (Home, `?seg=schedule`), `lib/fixtures` via `getMyFixtures`, `/coaching?tab=my-bookings`, `/academy/plan`, parked fixture pages.

## What Schedule shows

Club fixtures only. `getMyFixtures` takes up to 28 and returns `[]` on any error. Rows link to `/availability`, a parked fixtures page. The coaching row links to `/community/partnerships?view=find&want=coach&role=coach`.

## What it does not show

Coaching bookings (pending, confirmed, completed, cancelled exist on `/coaching`), practice plan sessions, lessons due, training sessions, Net Lab sessions, availability responses.

## Findings

- **P4-01 (P1)** Links to a parked page; in launch config the fixtures flag is off so the page is probably empty or redirects. Decide whether Schedule is a launch feature.
- **P4-04 (P1)** Error shown as "No fixtures listed yet."
- **P4-06 (P1)** No bookings on Schedule.
- **P4-48 (P2)** Time zones: no explicit Europe/London handling found in `PlayerSchedule`; the wellness code uses `ukToday()`. Verify date display for bookings near midnight.

Recommendation: a single dated list merging bookings, fixtures and plan sessions, each linking to its detail. Complexity M-L; needs a bookings query on Home.
