# Safeguarding audit (`/safeguarding`)

Screenshots: `safeguarding-1440/390`. Source: `SafeguardingV6` -> `safeguarding.template.tsx` (68 lines), `safeVals` in `pages-logic.ts`. Complexity: low. No policy or control was changed.

**Exact copy.** "Built for juniors first." / "Safeguarding is on by default from day one. It is always free for parents and clubs." Six protections. Proposed heading: **Safeguarding at every level of cricket.**

## Claim against enforcement

| Public claim | Evidence in code | Result |
|---|---|---|
| Parent approval for junior accounts | consent routes `/account/guardian-consent`, `/safeguarding/upload-consent`; `parent_child_links` | Present; exact account gate not traced |
| No direct adult-to-child messaging; all via verified parent or club admin | `community/service.ts` allows an adult and a junior to talk only through a parent-approved contact, and junior DMs are behind `COMMUNITY_JUNIOR_DMS` (comment line 31) | Conditionally true. "No private adult-to-junior chats" is an absolute claim resting on a flag and on parent-approved contacts. Wording should match |
| Adults only for now; under-18s out of adult spaces | `communityOpen()`, `juniorsOpen()`, `UNDER_18_LOCK_ENABLED` (environment, not read) | Depends on production configuration |
| DBS check before bookings | `coachAccess(dbs_checks)` in `api/coach/sessions/route.ts` | Verified for sessions. Not traced for clip reviews or marketplace outreach |
| Private clips unless shared | replay `access.ts`, coach progress rule | Plausible; not fully traced |
| Report a concern; reports go to the club safeguarding officer and SHIFTUP Admin | `api/safeguarding/report/route.ts` inserts into `safeguarding_incidents`; recipient routing not traced | Unverified |
| "Safeguarding is on by default", "always free for parents and clubs" | pricing code has no charge for consent | Plausible |

## Findings

| # | Priority | Finding |
|---|---|---|
| 1 | P0 | Wellness privacy. Wellness pillar says "check-ins remain private to you". Adults can opt in to share weekly averages with club coaches (never notes, never under-18s). The line is true for juniors and for adults by default, and needs "unless an adult chooses to share weekly averages with their club coaches" or similar. Raised for the owner; not changed. |
| 2 | P0 | Absolute messaging claim relies on flags (above). |
| 3 | P1 | "Under-18s are kept out of adult spaces" vs FAQ "Parents decide community access" (a contradiction). |
| 4 | P1 | "Adults only for now" invites expectation of change; Phase 2 Community page avoids it. |
| 5 | P1 | No mention of moderation here although Community uses AI moderation ("Checking...") and report/block; the audit brief names moderation. |
| 6 | P1 | The page has six cards and a CTA; no link to the privacy policy, upload consent or how to contact the safeguarding lead. |
| 7 | P2 | "Built for juniors first" sits oddly beside the adult-only Community and adult-first product; consider the proposed heading. |
| 8 | P2 | Hero copy is generic ("Safe from the first session."). |

**Accessibility.** One `main`, one `h1`; icons are decorative. **Responsive.** No overflow.

**Recommendation.** Rewrite each protection as "what happens, who controls it", with wording that holds if a flag changes, link to policies, and add a "what we do not do" line. Verify report routing first.
