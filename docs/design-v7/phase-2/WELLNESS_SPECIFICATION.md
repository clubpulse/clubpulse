# Wellness pillar specification (`/pillars/wellness`)

Surfaces: ivory hero (arched photograph), navy readiness, ivory preparation, navy reflection and recovery, ivory privacy, navy "informed" panel, ivory CTA. Accent: pink (fills and rules only on ivory).

Source: `src/components/pillars/wellness/{copy.ts,WellnessPage.tsx}`; check-in labels, routine blocks and recovery text are read from `src/content/v1/wellness.json`. Metadata title "Cricket Training Readiness & Wellness | ShiftUp".

Check-in demo: two accessible tabs. In the app: Sleep, Mood, Soreness, three taps (`expo/app/checkin.tsx`). On the web: Sleep, Mood, Soreness, Stress on a one-to-five scale plus an optional private note (`readiness.ts`). Labelled illustrative.

Privacy wording is exactly as specified and matches `parent/progress/page.tsx` ("Nothing from Wellness is read here"). Fitness is not showcased (`FITNESS_NEEDS_QUALIFIED_COACH_REVIEW`). Removed: parent-can-view claims, the "energy" question, the five-step native bars.
