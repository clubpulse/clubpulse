# FAQ audit (`/faq`)

Screenshots: `faq-1440/390`. Source: `FaqV6` -> `faq.template.tsx` (69 lines); content in `faqVals` (`pages-logic.ts`). Complexity: low. Heading "Good questions." Five groups, fifteen questions, accordion.

| Group | Question | Answer status | Issue |
|---|---|---|---|
| Getting started | Is SHIFTUP free to start? | Accurate | none |
| | Can one account have more than one role? | Not traced | "switch roles in one tap in the app" unverified |
| Filming and 3D analysis | What do I need to film? | Mostly accurate | "level at chest height" matches `film-guide.ts`; omits 60 fps and side-on/front-on choice |
| | What do I get back? | **Unsupported** | "a 3D replay you can view from any angle" depends on `NEXT_PUBLIC_3D_TECHNIQUE_ENABLED` (open PR); "one priority fix" conflicts with the Phase 2 wording (observations, one lesson per point) |
| | Who can see my clips? | Plausible | private by default; shared with coaches you choose (coach progress rule needs a confirmed booking) |
| Safeguarding and juniors | How are junior accounts protected? | **Contradiction** | "Parents decide community access, which is off by default" vs Safeguarding and Parents pages: not open to under-18s |
| | Can coaches message my child directly? | Absolute | "No direct adult-to-child messaging ... every coach is DBS verified". DBS is verified for bookings only; messaging rule depends on flags (see SAFEGUARDING_AUDIT) |
| | Do parents pay for safety controls? | Accurate (consent is free) | Parent Pass £2.99 vs £4.99 elsewhere should be linked |
| Pricing, Club 20% and Scores | How does billing work? | Accurate for web checkout | "Your plan unlocks instantly" untested; Stripe used elsewhere |
| | How does the Club 20% saving work? | Accurate in rule (`CLUB_MEMBER_DISCOUNT_PERCENT`) | club plans are "coming soon" |
| | Can I combine savings? | Accurate order | depends on Scores decision |
| Coaches and small groups | How do coaches set prices? | Accurate | £10 minimum verified |
| | Who pays the 5% fee? | Accurate | default `coach_100`, split and payer modes verified |
| | What are small-group sessions? | Not traced | refund-in-full rule is in `payments/small-group.ts` (not read) |

## Issue register

| # | Priority | Issue |
|---|---|---|
| 1 | P0 | 3D replay answer. |
| 2 | P0 | Community access contradiction. |
| 3 | P1 | Absolute messaging and DBS claims. |
| 4 | P1 | No answers on: what Analysis is not (measurement accuracy), what Wellness shares with coaches, Community availability, how to delete an account or data, what happens to clips, availability of the app versus web, which devices. |
| 5 | P1 | Information architecture is by feature owner, not by question. Recommended groups: Start here; Filming and Analysis; Learning (Academy); Wellness and privacy; Juniors and parents; Plans, billing and Scores; Coaches; Clubs. |
| 6 | P2 | Questions are short but answers include product jargon ("pose overlay", "Form Guide"). British English is consistent; cricket terms are sparse. |
| 7 | P2 | Accordion: confirm `aria-expanded` and focus order (not verified by screen reader). |
| 8 | P2 | No FAQ schema or contact route for unanswered questions. |
