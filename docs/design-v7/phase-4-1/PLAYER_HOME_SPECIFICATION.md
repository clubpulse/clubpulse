# Player Home specification (Phase 4.1)

Source: `src/app/(dashboard)/dashboard/page.tsx`, `src/components/home/{HomeTabs,TodayPlayer,PlayerProgress,PlayerSchedule}.tsx`.

## Order of the Today view
1. Heading with the Today / Progress / Schedule tabs (keyboard accessible, `?seg=`).
2. Technical focus (latest saved), or first-analysis guidance ("Film one clip to get your first technical focus."), or an error panel if analyses could not load.
3. Continue training (next Academy lesson from the focus where one maps).
4. Upcoming sessions: verified coaching bookings (pending or confirmed, today onward), and fixtures only when the fixtures feature is open.
5. Progress summary: nets this week, Scores earned this week, clips analysed (true total).
6. Daily check-in row, only when Wellness is open and the account is not junior.
7. Coach AI row: to `/companion` when entitled, otherwise to `/plan` with "Part of a paid plan".

## Corrections made
- Next session no longer links to the parked `/availability` page. Bookings link to `/coaching?tab=my-bookings`.
- Individual results open `/sessions/{session}` or `/sessions/r-{id}` (both permission-checked).
- "Clips analysed" is the true total with a caption stating how many feed the assessment (30).
- Failed requests show "Unavailable" or an error panel, never 0.
- No invented streaks, percentages or readiness. "Technical focus" replaces "One fix".

## Unchanged
Role and age restrictions, ownership checks, data access (only scoped query additions), feature flags.

## Not verified
No authenticated browser review, phone, Firefox, WebKit or screen reader (see AUTHENTICATED_TEST_ENVIRONMENT.md).
