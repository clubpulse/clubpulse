# Coaches page specification

Route `/roles/coaches`. Component `public/coaches/CoachesPage.tsx`. Title "Cricket Coaching Tools & Player Development | ShiftUp". Hero "MAKE EVERY SESSION COUNT." CTA "Get started as a coach".

## Sections (nine)
Workspace (labelled illustrative layout), feedback on a delivery, following players' progress, organising sessions, focused coaching communication, professional responsibilities, memberships, closing CTA, plus the hero.

## Verified against source
- Notes: a coach can add a written note (up to 500 characters) or a voice note (up to 60 seconds) pinned to one delivery (`api/balls/[ballId]/notes`). Under-18 players need a valid DBS check on record.
- Players list and analyses need a booked, confirmed or completed session (`api/coach/students`, `api/analysis/player-progress`).
- Sessions and prices: two price sheets (analysis, one-to-one), minimum £10, 5% fee, fee mode default "coach pays" (`api/coach/pricing`).
- DBS: in-date DBS gives full access; otherwise limited (no under-18 students; under-18s appear by first name) (`lib/launch/rules.ts`).
- Qualifications log is a record, not an endorsement or accreditation.

## Corrections (P0)
Private adult-to-junior direct chat no longer depicted. Coach messaging is switched off unless `COACH_CHAT_ENABLED=true`, which could not be confirmed, so the communication section shows a delivery note, labelled "Illustrative example: a note from a coach to an adult senior squad player, a spin bowler". Wellness statement says coaches cannot see individual check-ins and that sharing of averages is not yet available in the app. 3D claims removed.

## Open
Production presence of the delivery-notes migration (`coach_may_note_ball`) is unverified.
