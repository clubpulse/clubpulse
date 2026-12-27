# Academy pillar specification (`/pillars/academy`)

Surfaces: navy hero, ivory fundamentals, navy progression, forest nets, ivory feedback, navy habits and CTA. Accent: teal.

Source: `src/components/pillars/academy/{copy.ts,AcademyPage.tsx}`. Metadata title "Cricket Academy & Training Programmes | ShiftUp".

Programme-first: a "Skill pathways" sheet in the hero, the four real tracks, one real lesson shown in part (`skills-front-foot-drive`), a Learn / Practise / Review progression, pathway ladders, a real Try-it drill (`skills-grip-stance`), and two real technical-point-to-lesson links (Head stability to "Grip, stance and backlift"; Front elbow height to "The front-foot drive").

Only pathways with no lesson in `COACH_REVIEW_LESSON_IDS` are shown (currently Batting and Fielding); this is computed, not hard-coded. Removed: Scores wallet, fixed Scores amounts, Coach AI plan claims, any claim that every analysis creates a multi-drill programme.
