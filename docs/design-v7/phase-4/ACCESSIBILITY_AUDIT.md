# Accessibility audit (application)

Audit only. **Limitation, stated plainly:** authenticated pages could not be rendered in this session. The local review server runs with dummy Supabase settings, no seeded account or test fixture exists in the repository for sign-in, the local Supabase stack is not running (no `supabase` CLI is available; only Docker), and bypassing authentication, age restrictions or consent gates is not permitted. So **no authenticated screenshots exist and none have been fabricated.** What follows is a source audit plus the public pages checked in Phase 3.

## Source observations

| Check | Result | Verification |
|---|---|---|
| Frame scrubber labelled | yes (`aria-label`) | S |
| Previous and Next frame buttons | present | S |
| Coach AI chips touch target | 44 px minimum height | S |
| Profile edit link | 44 px minimum | S |
| `/coaching` tabs `aria-current="page"` | yes | S |
| Pages without an `h1` in the page file | `/community`, `/community/feed`, `/community/notifications`, `/marketplace`, `/profile`, `/launch-scores`, `/companion`, `/academy`, `/onboarding`, `/academy/lesson/[id]`, `/sessions/[id]` (component supplies one), wellness pages (frame supplies one) | S; needs render check |
| Charts text equivalents (My Progress `Series`, `TrendChart`) | not verified | none |
| Muted text contrast (`rgba(232,237,245,0.3)` and `0.55` on `#0A1024`) | `0.3` is likely below 4.5:1; not measured | none |
| Reduced motion | `Glyph` motion stops for reduced motion (CSS); other motion not audited | S (comment) |
| Video controls keyboard use | not verified | none |
| Colour-only status | booking statuses use text plus colour; progress deltas not checked | S |
| Focus handling in Modal/`useDialog` | present as a hook; not exercised | S |
| Chat live region | `ChatWindow` messages have no `aria-live` seen | S |

## Findings

- **P4-16 (P2)** Confirm one `h1` per page in a rendered pass.
- **P4-88 (P1)** Coach AI replies are not announced to assistive technology (no live region found), and the chat has no "AI" label.
- **P4-89 (P2)** Video and overlay controls: keyboard and screen reader behaviour unverified; this is the highest-risk area because the core product is visual.
- **P4-83 (P2)** Contrast measurement of muted tokens needed.
- **P4-90 (P2)** Phase 3 limits carry forward: desktop public nav items 28 px high; no physical device, Firefox, WebKit or screen reader testing was done.

## How to close the gap

Create an isolated fixture: a throwaway local Supabase project with seeded adult, junior-with-consent, no-analysis, pending and failed analysis accounts (labelled simulated data), then run `/tmp/qa/qa.mjs` style checks at 1440 and 390 with axe. This needs sign-off on the fixture approach and Docker with the Supabase CLI.

Not verified on a physical phone, in Firefox, in WebKit, or with a screen reader.
