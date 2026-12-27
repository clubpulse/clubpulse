# Community pillar specification (`/pillars/community`)

Surfaces: navy hero with neutral floodlit-nets photograph (`01.webp`; `05.webp` withdrawn because the age of the people shown cannot be verified), forest editorial statement, navy desktop-web feed demo, ivory "find your place", forest eligibility, navy CTA. Accent: blue.

Source: `src/components/pillars/community/{copy.ts,CommunityPage.tsx}`. Metadata title "Cricket Community | ShiftUp".

Demo: a browser-frame feed with real features only (scopes, composer, replies, moderation, report and block), clearly labelled sample content. No native phone mock, no parent approval toggle, no "Respect and Reply", no junior imagery (`12.webp` removed).

Eligibility wording: adults 18 and over; web only; under-18s cannot currently use Community; availability depends on current configuration. `communityOpen()` and `juniorsOpen()` are environment-driven and cannot be read from a public page, so availability is not asserted; this is a stated limitation.
