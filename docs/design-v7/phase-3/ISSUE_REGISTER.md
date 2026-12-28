# Prioritised issue register

P0 = factually wrong or unverifiable claim, or a contradiction a visitor can see. P1 = material UX, accuracy or accessibility. P2 = polish.

| # | P | Page | Issue | Doc | Phase 3 status |
|---|---|---|---|---|---|
| 1 | P0 | Parents | £4.99 vs £2.99 Parent Pass | PARENTS, PRICING | Corrected: £2.99 from plan table |
| 2 | P0 | Scores | earning amounts contradict launch rules; flag off | SCORES | Corrected: amounts, conversions, multipliers removed |
| 3 | P0 | Pricing/Players | Coach AI caps, multipliers, limits not found in code | PRICING | Corrected: unsupported allowances removed; paid-benefit gap logged as commercial blocker |
| 4 | P0 | Players | Coach AI "Live now"; 118.4 km/h | PLAYERS | Corrected |
| 5 | P0 | Coaches/FAQ | 3D claims | COACHES, FAQ | Corrected |
| 6 | P0 | FAQ | Community access contradiction | FAQ | Corrected: no future junior Community wording |
| 7 | P0 | Coaches | readiness wording and direct message with a possible junior | COACHES | Corrected: delivery note demo labelled illustrative; adult/senior spin bowler; no junior chat |
| 8 | P0 | Wellness (Phase 2) | "private to you" omits opt-in adult sharing | SAFEGUARDING | Corrected with verified shorter wording; full adult-share sentence held (no opt-in UI) |
| 9 | P1 | Safeguarding | absolute messaging and DBS claims; report routing unverified | SAFEGUARDING | Corrected: no absolutes; routing and response times not promised |
| 10 | P1 | about, our-story, contact | no `main` landmark | OTHER | Corrected: one main on all public pages |
| 11 | P1 | four pages | legacy nav and footer system | SHARED | Corrected: shared V6Nav/V6Footer via PublicShell |
| 12 | P1 | Roles | three near-identical templates and repeated pillar copy | PLAYERS, SHARED | Corrected: individual typed page components |
| 13 | P1 | Pricing | two billing stacks (Square and Stripe) described as Square only | PRICING | Reviewed: page states Square for individual memberships; Stripe plumbing noted for owner |
| 14 | P1 | Footer | "illustrative" line over real prices | OTHER | Corrected: footer line replaced |
| 15 | P1 | FAQ | information architecture and missing questions | FAQ | Corrected: seven groups, search and filter |
| 16 | P1 | Roles/Parents | future under-18 Community wording | PARENTS | Corrected |
| 17 | P2 | Several | generic phrasing; sparse cricket terms; duplicate auth routes; legacy page source files | various | Partly: legacy files orphaned, retained for Phase 1 tests; scheduled for removal |

## New items raised in Phase 3

| # | P | Item | Owner |
|---|---|---|---|
| 18 | P0 (commercial) | Paid access is a binary gate on three AI routes only; no tier-level entitlements; coach and parent plans purchasable without a payment switch (see COMMERCIAL_READINESS_REGISTER.md) | Commercial and engineering |
| 19 | P1 | No adult wellness-share opt-in UI although `get_consented_readiness` exists | Product |
| 20 | P1 | No Scores rules page | Commercial |
| 21 | P1 | Coach messaging flag and delivery-notes migration presence in production unverified | Engineering |
| 22 | P2 | Shared nav links 28px tall (above WCAG 2.2 AA 24px, below 44px) | Design |
| 23 | P2 | Sign-in, sign-up, join: axe "region" notes, one small target each | Engineering |
| 24 | P2 | Our Story founder quote removed pending confirmation | Founders |
| 25 | P2 | Platform availability (app versus web) not stated in FAQ | Product |

