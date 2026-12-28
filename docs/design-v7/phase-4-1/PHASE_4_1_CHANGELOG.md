# Phase 4.1 changelog

- New kit `src/components/app/kit/`.
- Player Home rebuilt on the kit with the specified order; `lib/home/player-home{,.server}.ts`.
- Terminology: `lib/analysis/terminology.ts` and edits across analysis files (see register).
- Speed removed from single-clip UI; progress charts show the technique assessment only.
- Coach AI: AI identification, safety line, log region, entitlement notice, starter chip.
- 3D wording: tab 'Show 2D'/'3D' pair now '2D view' and '3D view'; heading '3D movement visualisation'; caption states assumed scale, depth not measured, visual aid only (replaces the earlier aria-label override).
- Tests: Home source-order and no-parked-link tests, `lib/home/__tests__/player-home.test.ts`.
- Docs in this folder. Expo/native app untouched. No migrations.

## Closure additions

- Technique assessment note rewritten to match the rules-based method (average of body-position checks against target ranges, one camera angle, needs three clear readings).
- Isolated test environment: `test-env/`, `scripts/test-env/` (guard, validate, prepare, seed, reset, migration checks), `e2e/` Playwright package, `.gitignore` entries, real-Postgres seed and guard tests.
- Docs: AUTHENTICATED_TEST_ENVIRONMENT (rewritten), TEST_FIXTURE_SPECIFICATION, NET_LAB_MEASUREMENT_REVIEW, PHASE_4_2_ANALYSIS_SPECIFICATION, JUNIOR_ACCESS_POLICY and JUNIOR_ACCESS_SECURITY_QA (pointers).
- Safeguarding enforcement is **not** in this branch: PR #383 from main.
- No migrations, no Expo or native change, no algorithm change.
