# Staging setup report (Mon 2026-12-28)

## Status: not provisioned. Blocked on account structure and network, not on approval.

Authorised: a separate free-tier Supabase project `shiftup-v7-staging`, zero additional expenditure, synthetic data only.

### What was found
- The signed-in Supabase account has one organisation, "Clubpulse", on the **Pro plan**, with one project (production).
- Creating a project inside that organisation is billed: the dashboard shows micro compute at about $10 a month, billed hourly even when idle. That breaks the zero-expenditure condition, so nothing was created.
- The dashboard states that up to 2 free projects are allowed across all organisations, but only by creating a **free organisation** first. That is a new account-level object, so it was not created without being asked.
- Region: not reached (the form was not completed).

### A second blocker, independent of cost
This Claude workspace cannot reach `*.supabase.co`, `api.supabase.com` or the Supabase CLI registry (network allowlist), and there is no container daemon. So even a free staging project could not be seeded, migrated or driven by Playwright from here. It would need either those hosts to be allowed, or the work to run on a machine you control (the Claude desktop app computer with Docker, or CI).

### Options for the owner (any one unblocks)
1. Create a free organisation (for example "ShiftUp Staging") and tell me to proceed; then create `shiftup-v7-staging` there in the browser pane. Also allow `*.supabase.co` and `api.supabase.com` for this workspace, or run the seed and Playwright on your computer.
2. Run staging locally with the Supabase CLI and Docker on your computer (zero cost, no hosted project), using the existing `test-env/` scripts.
3. Approve about $10 a month for a small project in the Pro organisation (not recommended; outside the stated zero-cost boundary).

### Credentials
None were requested or handled. No password, token or key was typed into chat, a file or the repository.

### Schema-only export
Not taken. The procedure in `AUTHENTICATED_TEST_ENVIRONMENT.md` section 10.2 stands. The SQL editor and `pg_dump` route both need either the allowed hosts or the owner's computer. Catalogue facts already verified are in `MIGRATION_FIDELITY_REPORT.md`.
