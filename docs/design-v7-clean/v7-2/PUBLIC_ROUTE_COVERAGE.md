# Public route coverage

Production build, `next start`, local. HTTP status only; this is a smoke test, not a visual review.

200: `/`, `/pillars/analysis`, `/pillars/academy`, `/pillars/wellness`, `/pillars/community`, `/roles/players`, `/roles/coaches`, `/roles/parents`, `/pricing`, `/scores`, `/safeguarding`, `/faq`, `/about`, `/our-story`, `/contact`, `/terms`, `/privacy`.
308 (redirect, as designed): `/sign-in`, `/sign-up`.
404 (fixture routes, as required in production): `/dev-preview/player-home`, `/dev-preview/net-lab-review`.

Visually reviewed in V7.2: homepage (1440, full page), Analysis (1440, full page), Players journey stages. All other routes: not visually reviewed in this pass. Join, waitlist, Cricket CV, badge, Scout and Live routes were not exercised.
