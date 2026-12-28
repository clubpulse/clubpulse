# Junior access policy

The policy, enforcement and tests live with the safeguarding change, which is a separate branch and draft PR from `main` (PR #383, `safeguarding/under-18-wellness-coach-ai`): `docs/safeguarding/JUNIOR_ACCESS_POLICY.md` and `docs/safeguarding/JUNIOR_ACCESS_SECURITY_QA.md` on that branch.

Summary: under-18 accounts, consented or not, cannot use Wellness or Coach AI. The rule is enforced on the server for every page, API route and server action, independently of navigation and of the under-18 lock flag, and fails closed. Analysis, Academy and development stay available. Community restrictions, flags, consent, row security and the lock are unchanged. This design stack does not depend on it; the Wellness and Coach AI screens in Phase 4.1 are presentation only.
