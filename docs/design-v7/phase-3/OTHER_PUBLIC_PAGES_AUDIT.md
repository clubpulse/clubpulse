# Other public pages

Screenshots in `screenshots/` named as below. Sources under `src/app/{about,our-story,contact,get-started,privacy,terms,refunds,scratch-card-rules,auth,join}`.

## `/about` (about) and `/our-story` (our-story)
Purpose: brand and founder story; audience clubs and players. Structure: legacy `MarketingNav` page with `ScrollReveal`. Copy: "Made by people who play on Saturdays." "It started with one club's Saturdays." Strong cricket voice ("Tea, banter and arguing about the batting order"). Issues: **no `main` landmark (P1)**; legacy nav says "Start free" and different links from V6 (P1); "Coach AI came when..." and "500 Scores equal £1" repeat unresolved product claims (P1); "Starting to contact clubs" status tile is a dated statement (P2); a quote attributes words to the founders (confirm). Recommended: move to the V6 shell, add `main`, keep the story.

## `/contact` (contact)
Purpose: club enquiry form ("Bring SHIFTUP to your club"). Copy states "In development", "nothing to pay on this site", "respond within 2 working days". Issues: **no `main` (P1)**; the form lists "Player Analysis and Coach AI" and "Community and juniors" as options, implying availability (P1); "within 2 working days" is a service promise to confirm (P2); Chairman/President role options are club-admin (good); a role "Player" and "Coach" can submit club enquiries (P2). Form fields were not tested live.

## `/get-started` (get-started)
Purpose: router between "Register your club" and "Join as a player". Copy: "Start on Free (£0), whether or not your club is on SHIFTUP yet. Analysis, community, wellness and the academy". Issues: lower-case "community", "academy" inconsistent with pillar names (P2); Coaches and Parents are not offered a path (P1); legacy nav (P1).

## Legal pages
`/privacy`, `/terms`, `/refunds`, `/scratch-card-rules` use `LegalPage`; one `main`, one `h1`. Not reviewed clause by clause (out of scope for design); check dates, entity name and contact email consistency (`CONTACT_EMAIL`) before launch, and that `refunds` agrees with Square month-on-month billing and the small-group refund rule.

## Auth and entry (`/auth/sign-up`, `/auth/sign-in`, `/join`)
`AuthShell`; headings "Start free with SHIFTUP", "Welcome back". `/join` redirects signed-out visitors to sign-up. Issues: duplicate routes (`/auth/login`, `/auth/signup`) (P2); sign-up page text is minimal (233 characters), so reassurance on consent and plans is absent (P2); not checked with a screen reader.

## Waitlist and token pages
`/waitlist/[clubId]` is a form that needs a club id; `/live`, `/scout`, `/cv`, `/badge`, `/net-lab-replay` are token or share pages (see inventory). Not captured. Check each carries `noindex` where private (robots disallows only some).

## Footer
The V6 footer says "Values shown on this site are illustrative." That blanket line undermines the real prices on Pricing (P1 wording).
