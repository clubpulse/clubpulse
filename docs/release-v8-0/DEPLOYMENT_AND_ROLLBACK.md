# Deployment sequence and rollback (proposed; nothing run)

Pre-conditions: every item in RELEASE_BLOCKER_REGISTER.md marked Blocker is closed and the owner has given explicit final approval.

## Sequence
1. Freeze main; record its SHA and the current production deployment ID (rollback target).
2. Read-only check of production: migrations applied, flag values, GVHMR off.
3. Take a database backup or point-in-time marker (owner, Supabase).
4. Apply the three migrations in order (owner or authorised session), then run the read-only reconciliation queries in rc2/commercial/FINANCIAL_RECONCILIATION_AND_MIGRATION_VERIFICATION.md and compare balances before and after.
5. Merge the release branch to main by reviewed PR; Vercel builds the production deployment.
6. Verify the deployed commit equals the merge SHA; smoke test public routes, sign-in, an adult and a junior account, Scores display, Analysis, Net Lab, 3D replay (fallback and realistic), fixture routes 404.
7. Native: submit only after the web release is stable; OTA/store steps are separate and need their own approval.

## Rollback
- Web: promote the previous production deployment (Vercel rollback). Instant, no data change.
- Migrations: rollback scripts per migration (docs/design-v7-clean/rc1 and rc2 commercial folders). Migration 1 creates a table and replaces a function: roll back by restoring the previous function definition; keep the new table (append-only). Never rewrite or reprice historical rows.
- Flags: return any changed flag to its recorded previous value.
- Native: stop a staged rollout; previous binary remains for existing users.
