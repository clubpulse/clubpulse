# Application shell and navigation audit

Audit only. Nothing was changed. Verification key: **S** = read in source, **T** = a test in the repo covers it, **R** = rendered in a browser (none; see ACCESSIBILITY_AUDIT for why authenticated rendering was not possible).

## What the shell is

`src/components/layout/DashboardShell.tsx` wraps every `(dashboard)` page and `/analyse` for signed-in users (S). It renders the `app-v6` shell: Sidebar and Navbar (desktop), SectionTabs, BottomNav (mobile), NavTiming. It also runs the account gates in this order: under-18 lock (`accountLockFor`, shows `LockedAccount`), then the app-view branch, then date-of-birth and guardian-consent prompts, then the onboarding redirect (`needsOnboarding`). The lock deliberately runs before the app-view branch so the app-view cookie cannot skip it (S, comment in source).

**App-view cookie.** When `APP_VIEW_COOKIE === '1'` the web navigation is hidden because the page is shown inside the phone app. Pages that hide their own header do so with `hideHeaderInApp`.

## Navigation definitions found

| File | Purpose | Notes |
|---|---|---|
| `src/lib/nav/menu.ts` | Sidebar groups (`NAV_GROUPS`: Fixtures, Analysis, Community, Wellness, Academy, Rewards, Club), `adult` flag, `canSee`, `isParked`, `isParkedPath` | Parked pages redirect to `/dashboard` in `src/proxy.ts` |
| `src/lib/nav/hubs.ts` | Role tab bars and segments (PLAYER, COACH, PARENT, ADMIN), `hideForJunior` | Mirrored by `expo/lib/hubs.ts` |
| `src/lib/nav/bottom.ts` | Mobile BottomNav items | |
| `src/lib/nav/role-pages.ts`, `pillars.ts`, `pillar-facts.ts` | Landing paths per role, pillar pages and facts | |
| `expo/lib/menu.ts`, `hubs.ts`, `pillars.ts`, `rolePages.ts`, `roleTabs.ts` | Phone app copies | Read only; not modified |

**Finding P4-22 (P2): five web navigation definitions plus the Expo copies.** A test (`src/__tests__/app-shell.duplicate-nav.test.ts` and a hubs parity test) guards some duplication (T). The tab and segment keys in `lib/nav/hubs.ts` and `expo/lib/hubs.ts` are identical (checked by diffing the `key:` values, S). Parity of labels, hrefs and junior rules between `menu.ts` and `expo/lib/menu.ts` was not independently proven. Recommendation for Phase 5 or later: one nav source of truth with generated Expo output. Complexity: M.

## Player hub

PLAYER hub tabs mirror the four pillars with segments (for example Wellness has Overview, Mental Skills, My Routine, Recovery, Fitness, Support). Wellness and Community are `hideForJunior` (S). Home is `/dashboard` with `HomeTabs` (`?seg=progress|schedule`); coaches and parents are redirected to their `landingPath`.

## Launch gating of navigation

`LAUNCH_HREFS` lists what is open at launch (Analysis: `/analyse`, `/coaching`, `/development`, `/player-report`, `/coaching-history`, `/form-guide`, `/companion`, `/highlights`, `/log-performance`, `/mentor-match`, `/opposition-intel`, `/cricket-cv`; Academy: `/academy`, `/academy/plan`, `/games`, `/qualifications`; Wellness six pages; Rewards earn and spend). Anything not listed is parked.

**Finding P4-01 (P1): a live link points at a parked page.** Home "Next up" and the Schedule fixture rows link to `/availability`, which is a `FIXTURE_HREFS` page. With `NEXT_PUBLIC_FIXTURES_ENABLED` off, `proxy.ts` sends the player to `/dashboard`. The tap appears to do nothing. Fix direction: hide the link, or link to a read-only fixture view, when the fixtures flag is off. Complexity: S.

## Other shell observations

- **Notifications** have no global entry. They live at `/community/notifications` and are unavailable while Community is closed (S). Player-facing alerts (booking confirmed, analysis finished) therefore have no home at launch. P2. Complexity: M.
- **Account and role switching**: not found as a visible player control in the shell source reviewed; roles are chosen at onboarding and `landingPath` redirects. Not verified in a rendered page.
- **Back navigation**: several pages use a text link such as "← Academy" (S, `academy/progress`); others rely on the browser. No consistent back pattern. P2.
- **Active states**: `/coaching` tabs use `aria-current="page"` (S). Not checked everywhere.
- **Full page reloads**: `/coaching` tabs and filter chips are plain `<a href>` rather than `Link`, so each tab change reloads the page. P2, S.
- **Safe areas**: BottomNav safe-area padding was not verified (needs a device).
- **Deep links**: `/analyse?view=3d`, `?tab=netlab`, `?type=` and `/dashboard?seg=` are supported (S). Unknown or malformed values fall back to defaults in the pages read.

## Expo comparison (read only)

Phone app has its own screens for analyse, academy, ask-coach, launch-scores, my-progress, development and others (`expo/app/*.tsx`). Hub keys match. Whether copy and metric labels match between web and phone was not audited in this phase; recorded as an open item for the Expo phase.
