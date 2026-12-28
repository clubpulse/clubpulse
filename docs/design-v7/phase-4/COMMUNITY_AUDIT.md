# Community audit

Audit only. Sources: `src/app/(dashboard)/community/**` (16 routes), `components/community/*`, `lib/community/{service,rules}.ts`.

## Gating (verified in source)

- `communityOpen()` is true only when `COMMUNITY_ENABLED === 'true'`. Pages such as `/community/feed` return `ComingSoon` and do not load or post anything while closed.
- `juniorsOpen()` is true only when `COMMUNITY_JUNIORS_ENABLED === 'true'`. When off, juniors are shut out, invisible to others, cannot join or create sessions, junior matching is closed, and no private message to or from a junior works. `/community` shows `JuniorHold` for juniors.
- `juniorMessagingOpen()` additionally needs `COMMUNITY_JUNIOR_DMS === 'true'`; the comment says it must stay off until messages are moderated as sent and the safeguarding lead agrees. DOB confirmation by a club admin can be required (`DOB_CONFIRMATION_REQUIRED`, migration 026).
- Flags were not changed and this audit does not recommend changing them.

## Features found

Feed with scope filter (club and others, `SCOPES`), partnerships (find a coach, find a partner), connections and match (redirect to partnerships), sessions, net challenges, auction room (expo), fantasy (redirects to `/community` when not launched), notifications.

Tests exist for approvals, profile route, seasons, partnerships, adults-only and junior switches (`community.*.test.ts`), which is a good sign for safeguarding logic (T).

## Findings

- **P4-15 (P1)** At launch the whole Community tab is "coming soon". Home and nav copy must not suggest it is usable. Notifications also unavailable (see shell audit).
- **P4-53 (P1)** Reporting and moderation: not located in the files reviewed. Confirm a report control exists on feed posts and messages before Community opens. Not verified.
- **P4-54 (P2)** `/community`, `/community/feed` and `/community/notifications` have no `h1` in the page file.
- **P4-55 (P2)** Feed shows a viewer name derived from profile `display_name`, `full_name`, or "You". Check that adults see no junior content in any scope (tests suggest yes: T).
- **P4-56 (P2)** `ComingSoon` copy and its per-kind variants need an editorial pass (see EDITORIAL_AUDIT).
