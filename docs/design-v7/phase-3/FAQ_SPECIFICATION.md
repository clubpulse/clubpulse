# FAQ specification

Route `/faq`. Component `public/faq/FaqPage.tsx`, content `faq/data.ts`. Headline "Frequently asked questions."

Seven groups, 28 questions: Getting started, Analysis and filming, Academy, Wellness and privacy, Parents and safeguarding, Memberships and Scores, Coaches and clubs. Search input with a visible label and a live result count, topic filter buttons (`aria-pressed`), keyboard-operable accordion (`Accordion.tsx`: buttons, `aria-expanded`, `aria-controls`, region panels). Contact route to hello@shiftup.club.

Answers were rewritten from verified behaviour. Not asserted: app versus web availability (unconfirmed), Coach AI, 3D, paid-tier differences, Scores values, junior Community access. Where a fact is unconfirmed the answer says so rather than guessing.
