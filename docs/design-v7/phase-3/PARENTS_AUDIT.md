# Parents audit (`/roles/parents`)

Screenshots: `screenshots/parents-1440.jpg`, `parents-390.jpg`. Source: `site-content.ts` `P.parents` (line ~123). Complexity: medium.

**Purpose and audience.** Reassure parents of junior players, explain consent, and sell Parent Pass. Primary action "Start for free".

**Headings and exact copy.** "Peace of mind, by default." / "See what your junior is working on, approve their account and manage their safeguarding controls." "Calm, clear, in control." (Day one Approve, Each week See the focus, Before nets Know the plan, Always Stay in control). "Three calm screens." "Safeguarding comes first." "Reassurance, not pressure." Pricing "Safeguarding is always free." CTA "Set up a junior account."

## Findings

| # | Priority | Finding | Source |
|---|---|---|---|
| 1 | P0 | Price conflict. Benefit tiles say "PARENT PASS · £4.99/MO" three times; the plan card says "£2.99 /mo"; code is 299 pence (`payments/plans.ts`). £2.99 is the implemented price. | `benefits` vs `PR.parents` |
| 2 | P0 | Copy was corrected in the Phase 2 closure round: "wellness sharing off" became "wellness check-ins private". Under-18 readiness is never included in `get_consented_readiness` and the parent progress page reads no Wellness data (`parent/progress/page.tsx`). The page must keep not implying parent access to junior wellness. No remaining implication was found. | `benefits` |
| 3 | P1 | Parent Pass "Progress reports, match stats and coach feedback", "Coach communication oversight", "Unified training, fixtures and availability calendar". The parent progress page shows technique clips and marks only. Match stats, calendar and oversight were not found on that page. Verify. | `PR.parents` |
| 4 | P1 | Parent Pass "Up to 3 junior player profiles" limit not located in code. | `PR.parents` |
| 5 | P1 | "Approve the junior account before anything is uploaded" is consistent with consent routes (`/account/guardian-consent`, `/safeguarding/upload-consent`) but the exact gate was not traced. | steps |
| 6 | P1 | The Community is described four times on this page ("not open to under-18s yet" and "Any future opening ... would depend on parental verification"). Phase 2 removed future-junior advertising from the Community pillar; this page still advertises it. Also the FAQ says "Parents decide community access, which is off by default". Conflict with "not open to under-18s". | `safetyBody`, FAQ |
| 7 | P1 | "Coaches always contact you, never your child" and "Coach communication oversight". Reasonable, not enforced claim verified. | benefits |
| 8 | P2 | Tone is good: short, plain. "Peace of mind" and "Reassurance, not pressure" are slightly generic. Cricket content is thin (the demo uses "front arm", "shadow bowling"). | headings |
| 9 | P2 | A real-family photograph is not used; demo is a phone mock. Fine for safeguarding. | hero |

**Accessibility, responsive, animation.** As Players. No overflow at 390.

**Recommendations.** Fix £4.99. Move every parent privacy line to one block with the agreed wording (consent, approvals, clips private, wellness private). Retire future-opening wording once the Community decision is made. Verify each Parent Pass line against the parent progress and booking code before the redesign.
