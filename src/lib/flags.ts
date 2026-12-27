// Launch flags for what is hidden at launch. Everything here is off unless set to exactly "true". The pages and code
// stay in the repo; a flag only brings back the links and, for parked routes, lets the page open. Set in the
// environment (Vercel), never from the client. Next.js inlines NEXT_PUBLIC_* at build time, so each one is read by
// its full name, inside a function so a test can switch one.
//
// Existing flags live where they were: NEXT_PUBLIC_VOLUNTEERS_ENABLED, NEXT_PUBLIC_PAID_SCRATCH_CARDS_ENABLED and
// NEXT_PUBLIC_RAFFLES_ENABLED (src/lib/nav/menu.ts), COMMUNITY_ENABLED and the COMMUNITY_* family
// (src/lib/community/service.ts), NEXT_PUBLIC_3D_TECHNIQUE_ENABLED (open PR, kept as is).

/** The Fixtures group: Match Day, availability, team selection, Season Wrap. Off at launch. */
export const fixturesEnabled = (): boolean => process.env.NEXT_PUBLIC_FIXTURES_ENABLED === 'true';
/** A Club tab on the phone bar. Off at launch: the launch bar is Home, Analysis, Academy, Wellness, Community. */
export const clubTabEnabled = (): boolean => process.env.NEXT_PUBLIC_CLUB_TAB_ENABLED === 'true';
/** Club payments: Finance, Fee Offset, the Parent Payments step, the club admin finance tools. Off until after launch. */
export const clubPaymentsEnabled = (): boolean => process.env.NEXT_PUBLIC_CLUB_PAYMENTS_ENABLED === 'true';
/** The umpire experience. Deferred to the next update. */
export const umpireEnabled = (): boolean => process.env.NEXT_PUBLIC_UMPIRE_ENABLED === 'true';
/** Every menu page outside the launch set (extra sub-tabs). Turned on one at a time by adding to LAUNCH_HREFS or with this. */
export const extraTabsEnabled = (): boolean => process.env.NEXT_PUBLIC_EXTRA_TABS_ENABLED === 'true';

/** Pages in the menu at launch, per pillar. Anything else is parked unless EXTRA_TABS_ENABLED. */
export const LAUNCH_HREFS: readonly string[] = [
  // Analysis. The first seven are the home of the pillar. The last five sit under More so the home stays short.
  '/analyse', '/coaching', '/development', '/player-report', '/coaching-history', '/form-guide', '/companion',
  '/highlights', '/log-performance', '/mentor-match', '/opposition-intel', '/cricket-cv',
  // Academy: the home, this week's plan, daily games and the qualifications log
  '/academy', '/academy/plan', '/games', '/qualifications',
  // Wellness: exactly six sections. Overview, Mental Skills, My Routine, Recovery and workload, Fitness, Support.
  '/wellness', '/wellness/skills', '/wellness/routine', '/wellness/recovery', '/wellness/fitness', '/wellness/support',
  // Rewards: earn Scores, then spend them
  '/play', '/marketplace', '/kit-discounts',
  // Community (adults): Feed and Net Challenges. My Juniors is a parent's own children, live even while the network is closed.
  // Nets and Games stays at /community/near, behind the network flag.
  '/community/feed', '/community/challenges', '/parent/juniors',
  // Club admin
  '/admin/club', '/admin/club/members', '/admin/club/join', '/admin/club/safeguarding', '/admin/club/coaches',
];

/** Pages that belong to a flag. */
export const FIXTURE_HREFS: readonly string[] = ['/match-day', '/availability', '/team-selection', '/season-wrap', '/gut-feeling', '/admin/club/availability', '/admin/club/gut-feeling'];
export const PAYMENT_HREFS: readonly string[] = ['/finance', '/fee-offset', '/admin/club/finance'];

/** Net Lab contest (bowler vs batter, called by the phone). Phase 1: invisible unless this is exactly "true". */
export const netLabContestEnabled = (): boolean => process.env.NEXT_PUBLIC_NETLAB_CONTEST_ENABLED === 'true';
/** The XI Fantasy on Community. Off until The XI is rebranded and updated. */
export const xiFantasyEnabled = (): boolean => process.env.NEXT_PUBLIC_SHOW_XI_FANTASY === 'true';
