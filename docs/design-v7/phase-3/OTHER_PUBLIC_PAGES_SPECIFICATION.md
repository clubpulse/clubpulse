# Other public pages specification

## About, Our Story, Get Started
Rebuilt as typed components (`public/info/InfoPages.tsx`, copy in `info/copy.ts`) on `PublicShell`: shared nav and footer, one `main`, one h1 each. Routes unchanged.
- About: "Made by people who play on Saturdays." Six values. "Plain pricing" now states paid memberships are billed month on month; the old "from £29.99" club price was removed.
- Our Story: founder story preserved ("It started with one club's Saturdays."). Removed: the "In development" status block, "500 Scores equal £1", Coach AI as a shipped product. The pull quote attributed to both founders was removed because the quotation could not be verified; the story text and founder names (Harinarayanan J and Ishwar Suresh) remain. Owner may confirm and reinstate.
- Get Started: four entry routes (players, coaches, parents to `/auth/sign-up`; clubs to `/contact`) each with a Learn more link.

## Contact
`app/contact/page.tsx` moved onto `V6Nav`/`V6Footer` with `<main id="main">`. Form fields, validation, captcha and submission logic untouched (no enquiry was submitted in testing). Removed "We respond within 2 working days" (now "We will reply by email"), the "In development" status card and the club price line. Two needs labels reworded to match the product (`lib/enquiries/logic.ts`: "Safeguarding and junior accounts", "Player Analysis"); stored values are unchanged.

## Shared footer
The blanket "Values shown on this site are illustrative." line is replaced by Privacy, Terms and Contact links. Disclosures sit beside demonstrations (SampleTag, labelled examples).

## Legal pages
`/privacy`, `/terms`, `/refunds`, `/scratch-card-rules` use `LegalPage`; clauses untouched. Audit: one main, one h1, no axe violations at 390 and 1440.

## Sign-in, sign-up, join
Audited only, no logic changes. One main and h1. axe reports "region" (content outside landmarks) on two elements per page and one small touch target; recorded as P2 follow-ups.

## Indexing concerns (documented, not changed)
Auth pages are noindex. Token-bearing, private-share and waitlist routes should be confirmed noindex by the owning team; not altered here.
