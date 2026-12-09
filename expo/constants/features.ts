// Feature flags. Expo inlines EXPO_PUBLIC_* at build time, so a flag change needs a new build or OTA update.

// The Deals screen shows Awin discount codes. Keep this off until the advertisers are
// approved in Awin and the deals route serves real codes instead of sample data.
export const DEALS_ENABLED = process.env.EXPO_PUBLIC_DEALS_ENABLED === 'true';

// The Store and scratch cards. Keep this off until purchases go through Apple's in-app
// purchase, the draw happens on the server, and the prize codes are real: today the cards
// open for free, the buy buttons do nothing, and the brand codes are samples.
export const STORE_ENABLED = process.env.EXPO_PUBLIC_STORE_ENABLED === 'true';

// Paid scratch cards (£0.49 and £0.99) stay off. The rules page describes a free prize draw.
// TODO: Gambling Act review and age verification before this is turned on.
export const PAID_SCRATCH_CARDS_ENABLED = process.env.EXPO_PUBLIC_PAID_SCRATCH_CARDS_ENABLED === 'true';

// Raffles that sell tickets for Scores stay off.
// TODO: Gambling Act review and age verification before this is turned on.
export const RAFFLES_ENABLED = process.env.EXPO_PUBLIC_RAFFLES_ENABLED === 'true';

// The Community: the feed, Nearby, connections and messages. Keep this off until the Community
// tables exist in Supabase and COMMUNITY_ENABLED is set on the website, and until the App Store
// listing says the app has member content and messaging.
export const COMMUNITY_ENABLED = process.env.EXPO_PUBLIC_COMMUNITY_ENABLED === 'true';

// Volunteering (shifts, posting a shift, the volunteer badge) is parked for now. The screens still
// exist; nothing links to them until this is switched back on.
export const VOLUNTEERS_ENABLED = process.env.EXPO_PUBLIC_VOLUNTEERS_ENABLED === 'true';

// Legal pages, opened in the in-app browser. Apple and Google both require the privacy policy
// to be reachable from inside the app. They live on the website at /privacy and /terms; the
// two variables are only for pointing somewhere else.
const SITE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') || 'https://www.shiftup.club';
export const PRIVACY_URL: string | null = process.env.EXPO_PUBLIC_PRIVACY_URL || `${SITE}/privacy`;
export const TERMS_URL: string | null = process.env.EXPO_PUBLIC_TERMS_URL || `${SITE}/terms`;

// Launch bar: Home, Analysis, Academy, Wellness, Community. There is no Club tab at launch; a club admin reaches the
// Club screens from their Home. Set this to bring the tab back.
export const CLUB_TAB_ENABLED = process.env.EXPO_PUBLIC_CLUB_TAB_ENABLED === 'true';

// Fixtures, availability and the "Next fixture" card on Home are parked at launch. The code stays; set this to bring it back.
export const FIXTURES_ENABLED = process.env.EXPO_PUBLIC_FIXTURES_ENABLED === 'true';

// Launch keeps Home and every tab to the bare minimum. These bring the rest back; all default off.
// Home: the streak and shield, Bonus Points, the Scorebook list, Rewards and the upsell banner.
export const HOME_EXTRAS_ENABLED = process.env.EXPO_PUBLIC_HOME_EXTRAS_ENABLED === 'true';
// Tabs: every "Extras" tile, and the "Next in" teaser on Community.
export const TAB_EXTRAS_ENABLED = process.env.EXPO_PUBLIC_TAB_EXTRAS_ENABLED === 'true';
// The Run Chase Scores banner at the top of each tab.
export const RUN_CHASE_ENABLED = process.env.EXPO_PUBLIC_RUN_CHASE_ENABLED === 'true';

// Ask my coach: a chat between a student and a coach they have booked, readable by a junior's parent.
// Keep this off until COACH_CHAT_ENABLED is on for the website and the launch_tabs migration is applied.
export const COACH_CHAT_ENABLED = process.env.EXPO_PUBLIC_COACH_CHAT_ENABLED === 'true';

// "Continue with Apple" and "Continue with Google" on the sign-in and sign-up screens. Off until the providers are
// enabled in the Supabase dashboard, the Google client IDs are set and a build with the new native modules is out
// (docs/social-login-setup.md). A new build is needed to change it, because Expo inlines EXPO_PUBLIC_* at build time.
export const SOCIAL_LOGIN_ENABLED = process.env.EXPO_PUBLIC_SOCIAL_LOGIN === 'true';
