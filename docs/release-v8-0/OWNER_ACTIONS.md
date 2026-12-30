# Decisions and actions needed from the owner

1. Scope: ship the redesigned subset now, or wait for the full V8 redesign? (Recommended: decide after seeing the consolidated preview.)
2. Confirm PR dispositions in PR_AND_BRANCH_DISPOSITION.md, especially excluding 383, 385 and 366.
3. Run or authorise read-only checks of production: applied migrations, flag values, current `process_scores_payment` definition.
4. Provide a non-production Supabase with seeded role accounts (adult player, eligible junior, parent, coach, club admin) for authenticated testing, or confirm one exists.
5. Native: run the iOS and Android builds and device checks on the iMac (no `eas`, no store submission without approval).
6. Provide consented cricket clips and your SHIFTUP analysis results for product visuals and the GVHMR pilot; fill the consent record.
7. Safeguarding lead review of the junior Wellness threshold (age 14) before launch.
8. Final deployment approval, only after the blocker register is clear.
