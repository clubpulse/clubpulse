'use client';
// Phase 09C preview: player profile and cricket CV, plus remaining Phase 08 closure components.
// Every value is SYNTHETIC. Names are placeholders, the club is "Example Cricket Club" and nothing is real data.
import { useState, type ReactNode } from 'react';
import { CricketCVCard } from '@/components/cv/CricketCVCard';
import { CVTabs } from '@/components/cv/CVTabs';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { ScoresHistoryTable } from '@/components/profile/ScoresHistoryTable';
import { PlayersProgressView, type Loaded, type Player } from '@/components/coaching/PlayersProgress';
import { AddEntryForm } from '@/components/finance/AddEntryForm';
import { ClubProfileForm } from '@/components/club/ClubProfileForm';
import DbsCheckList from '@/components/club/DbsCheckList';
import IncidentList from '@/components/club/IncidentList';
import ShiftScheduler from '@/components/club/ShiftScheduler';
import VolunteerRoster from '@/components/club/VolunteerRoster';
import { ClubPlanCard } from '@/components/club/ClubPlanCard';
import { StripeConnectCard } from '@/components/club/StripeConnectCard';
import { SubscriptionCard } from '@/components/club/SubscriptionCard';
import { OnboardingChecklist } from '@/components/club/OnboardingChecklist';
import { JoinWithCode } from '@/components/club/JoinWithCode';
import DobConfirmList from '@/components/club/DobConfirmList';
import { FinancePreview, FixturesPreview } from './phase08c';
import type { FullCricketCV } from '@/lib/types/cricket-cv';
import type { UserProfile } from '@/lib/types/user';
import type { ScoresWallet } from '@/lib/types/scores';
import type { DbsCheck, SafeguardingIncident } from '@/lib/types/parent';
import type { ShiftWithSignups, VolunteerWithHours } from '@/lib/types/volunteer-shifts';
import type { ClubStripeAccount, ClubSubscription } from '@/lib/types/subscription';
import type { OnboardingStep } from '@/lib/admin/club-service';
import type { Progress } from '@/lib/analysis/compare';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
export const Box = ({ label, children }: { label: string; children: ReactNode }) => <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>;

// ---------- Cricket CV
const BASE_PROFILE = { id: 'cv1', user_id: 'u1', is_public: true, show_badges: true, show_qualifications: true, show_scores_balance: false, updated_at: '2026-12-01T00:00:00Z' };
const season = (id: string, y: number, club: string, m: number, r: number, hs: number | undefined, avg: number | undefined, w: number, bb: string | undefined) =>
  ({ id, user_id: 'u1', season: y, club_name: club, matches_played: m, runs_scored: r, wickets_taken: w, catches: 0, stumpings: 0, highest_score: hs, batting_average: avg, best_bowling: bb });

const CV_FULL: FullCricketCV = {
  profile: { ...BASE_PROFILE, share_slug: 'example-player', display_name: 'Sample Player A', tagline: 'Opening batter and part-time spinner', batting_style: 'right_hand', bowling_style: 'right_arm_off_spin', primary_role: 'batsman', highest_level: 'County league', years_playing: 9, clubs_played_for: 'Example Cricket Club, Sample Village CC', personal_statement: 'An invented statement to show the layout. Calm at the top of the order, keen to develop spin bowling.' } as FullCricketCV['profile'],
  seasonStats: [
    season('s1', 2026, 'Example Cricket Club', 18, 642, 104, 40.1, 9, '3/21'),
    season('s2', 2025, 'Example Cricket Club', 16, 488, 87, 34.9, 6, '2/18'),
    season('s3', 2024, 'Sample Village CC', 14, 301, 62, 25.1, 3, undefined),
  ],
  badges: [
    { name: 'Sample badge one', emoji: 'trophy', rarity: 'rare', awarded_at: '2026-06-01' },
    { name: 'Sample badge two', emoji: 'star', rarity: 'common', awarded_at: '2026-07-01' },
    { name: 'Sample badge three', emoji: 'trophy', rarity: 'legendary', awarded_at: '2026-08-01' },
  ],
  qualifications: [
    { name: 'Sample coaching award', category: 'Coaching', completed_date: '2025-04-10', is_verified: true },
    { name: 'Sample first aid certificate', category: 'Welfare', completed_date: '2024-09-02', is_verified: false },
  ],
  currentClub: 'Example Cricket Club',
};
const CV_SPARSE: FullCricketCV = {
  profile: { ...BASE_PROFILE, is_public: false, display_name: 'Sample Player B' } as FullCricketCV['profile'],
  seasonStats: [], badges: [], qualifications: [],
};
const CV_HIDDEN: FullCricketCV = { ...CV_FULL, profile: { ...CV_FULL.profile, show_badges: false, show_qualifications: false } };

export function CvPreview({ state }: { state: 'populated' | 'empty' | 'hidden' | 'public' | 'unavailable' | 'not-found' }) {
  if (state === 'unavailable') return <Box label="cricket CV page, load failure"><div className="p9c"><p className="p9c-plate p9c-note" role="alert"><b>Cricket CV unavailable</b>We couldn&apos;t load your Cricket CV (example error). Please try again.</p></div></Box>;
  if (state === 'not-found') return <Box label="public CV link, not found"><div className="p9c"><div className="p9c-plate p9c-note"><b>CV not found</b>This Cricket CV is not public or doesn&apos;t exist. The player may have made it private, or the link may be incorrect.</div></div></Box>;
  const cv = state === 'empty' ? CV_SPARSE : state === 'hidden' ? CV_HIDDEN : CV_FULL;
  return <Box label={`cricket CV, ${state}`}><div className="p9c" style={{ maxWidth: 1180 }}><CricketCVCard cv={cv} isPreview={state !== 'public'} /></div></Box>;
}
export function CvEditPreview() {
  return <Box label="cricket CV editor with tabs"><CVTabs cv={CV_FULL} /></Box>;
}

// ---------- Profile
const PROFILE = { id: 'u1', email: 'sample.player@example.invalid', full_name: 'Sample Player A', display_name: 'Sample A', primary_sport: 'cricket', is_active: true } as unknown as UserProfile;
const WALLET = { id: 'w1', user_id: 'u1', flexi_balance: 1850, reward_balance: 500, lifetime_earned: 4850, updated_at: '2026-12-01' } as ScoresWallet;
export function ProfilePreview({ state }: { state: 'populated' | 'sparse' }) {
  const history = state === 'sparse' ? [] : [
    { id: '1', kind: 'performance' as const, title: 'Net session logged', amount: 10, occurred_at: '2026-12-22T10:00:00Z' },
    { id: '2', kind: 'volunteering' as const, title: 'Helped set up the indoor nets', amount: 50, occurred_at: '2026-12-20T09:00:00Z' },
  ];
  return <Box label={`profile card, ${state}`}>{state === 'sparse'
    ? <ProfileCard profile={{ ...PROFILE, full_name: 'Sample Player B', display_name: 'Sample B', is_active: false } as UserProfile} wallet={null} roles={[]} />
    : <><ProfileCard profile={PROFILE} wallet={WALLET} roles={['player', 'club_admin']} /><ScoresHistoryTable items={history} /></>}</Box>;
}

// ---------- Players' progress
const PLAYERS: Player[] = [{ id: 'a', name: 'Sample Player A', sessions: 6 }, { id: 'b', name: 'Sample Player B', sessions: 1 }, { id: 'c', name: 'Sample Player C', sessions: 3 }];
const PROG: Progress[] = [{ kind: 'Cover drive', when: '2026-12-10T10:00:00Z', sessions: 3, overall: 72, comparison: null, trend: null }];
export function ProgressPreview({ state }: { state: 'loading' | 'empty' | 'unavailable' | 'populated' }) {
  const [open, setOpen] = useState<string | null>(state === 'populated' ? 'a' : null);
  const loaded: Record<string, Loaded> = { a: { state: 'ready', progress: PROG }, b: { state: 'ready', progress: [] }, c: { state: 'error', message: 'Could not load this player.' } };
  const players = state === 'loading' ? null : state === 'populated' ? PLAYERS : [];
  return <Box label={`players' progress, ${state}`}><PlayersProgressView players={players} failed={state === 'unavailable'} open={open} loaded={loaded} onToggle={(id) => setOpen(open === id ? null : id)} /></Box>;
}

// ---------- Club
const CLUB = { id: 'example', name: 'Example Cricket Club', short_name: 'ECC', sport: 'Cricket', location_address: '1 Placeholder Lane', location_city: 'Exampletown', location_postcode: 'EX1 1AA', ground_lat: null, ground_lng: null, primary_colour: '#10251E', secondary_colour: '#C6FF1A' };
const dbs = (i: number, name: string, status: DbsCheck['status'], expiry: string | null): DbsCheck & { user_name: string } =>
  ({ id: `d${i}`, club_id: 'example', user_id: `u${i}`, check_type: 'enhanced', certificate_number: null, issue_date: '2024-02-01', expiry_date: expiry, status, verified_by: null, verified_at: null, created_at: '2024-02-01', user_name: name } as unknown as DbsCheck & { user_name: string });
const DBS = [dbs(1, 'Sample Coach A', 'valid', '2027-01-20'), dbs(2, 'Sample Coach B', 'valid', '2028-05-01'), dbs(3, 'Sample Volunteer C', 'pending', null), dbs(4, 'Sample Coach D', 'expired', '2026-09-01')];
const inc = (i: number, severity: SafeguardingIncident['severity'], status: SafeguardingIncident['status'], conf = false): SafeguardingIncident =>
  ({ id: `i${i}`, club_id: 'example', child_id: null, reported_by: 'u1', severity, status, category: 'welfare_concern', description: 'An invented example description used only to show the layout of an incident record.', actions_taken: i === 1 ? 'Invented example of an action taken.' : null, outcome: null, is_confidential: conf, assigned_to: null, resolved_at: null, created_at: '2026-12-10T10:00:00Z', updated_at: '2026-12-10T10:00:00Z' } as SafeguardingIncident);
const SHIFT = (i: number, date: string, critical: boolean, n: number): ShiftWithSignups => ({
  id: `s${i}`, club_id: 'example', title: i === 1 ? 'Match day scoring' : 'Bar and tea service', description: i === 1 ? 'Invented description.' : null, role: 'general', shift_date: date, start_time: '12:00:00', end_time: '18:00:00', location: 'Example Ground', max_volunteers: 4, scores_bonus: 100, is_critical: critical, created_by: 'u1', created_at: '2026-12-01',
  signups: n ? [{ id: 'g1', shift_id: `s${i}`, user_id: 'v1', status: 'confirmed', check_in_at: null, check_out_at: null, hours_logged: null, scores_earned: 0, notes: null, signed_up_at: '2026-12-02', user_name: 'Sample Volunteer A', user_email: 'a@example.invalid' }, { id: 'g2', shift_id: `s${i}`, user_id: 'v2', status: 'completed', check_in_at: null, check_out_at: null, hours_logged: 5, scores_earned: 100, notes: null, signed_up_at: '2026-12-02', user_name: 'Sample Volunteer B', user_email: 'b@example.invalid' }] as ShiftWithSignups['signups'] : [],
  signup_count: n, spots_remaining: 4 - n,
} as ShiftWithSignups);
const VOLS: VolunteerWithHours[] = [
  { user_id: 'v1', user_name: 'Sample Volunteer A', user_email: 'a@example.invalid', role: 'general', total_hours: 42, total_shifts: 9, total_scores: 900, no_show_count: 0, last_shift_date: '2026-12-06' },
  { user_id: 'v2', user_name: 'Sample Volunteer B', user_email: 'b@example.invalid', role: 'general', total_hours: 17, total_shifts: 4, total_scores: 300, no_show_count: 2, last_shift_date: '2026-11-22' },
];
const SUB = { id: 'sub', club_id: 'example', tier: 'starter', status: 'active', stripe_customer_id: 'x', stripe_subscription_id: null, stripe_price_id: null, current_period_start: null, current_period_end: '2027-03-31T00:00:00Z', cancel_at_period_end: false, canceled_at: null, trial_start: null, trial_end: null, max_members: 100, max_scores_per_month: 1000, created_at: '', updated_at: '' } as ClubSubscription;
const STEPS: OnboardingStep[] = [
  { key: 'a', label: 'Add club details', description: 'Name, location and colours', complete: true, href: '#' },
  { key: 'b', label: 'Invite your first members', description: 'Share your join code', complete: false, href: '#' },
  { key: 'c', label: 'Add a fixture', description: 'Start collecting availability', complete: false, href: '#' },
];
const DOB = [{ userId: 'a', name: 'Sample Junior A', dob: '2014-05-03', age: 12, markedJunior: true, clubId: 'example' }, { userId: 'b', name: 'Sample Junior B', dob: '2012-11-20', age: 14, markedJunior: false, clubId: 'example' }];

export function ClubPreview({ part, state = 'populated' }: { part: string; state?: 'populated' | 'empty' }) {
  const empty = state === 'empty';
  switch (part) {
    case 'add-entry': return <Box label="add finance entry form"><div style={{ maxWidth: 440 }}><AddEntryForm clubId="example" /></div></Box>;
    case 'profile': return <Box label="club profile form"><ClubProfileForm clubId="example" club={CLUB} /></Box>;
    case 'dbs': return <Box label={`DBS checks, ${state}`}><DbsCheckList checks={empty ? [] : DBS} /></Box>;
    case 'incidents': return <Box label={`safeguarding incidents, ${state}`}><IncidentList initialIncidents={empty ? [] : [inc(1, 'high', 'under_review', true), inc(2, 'low', 'reported'), inc(3, 'medium', 'resolved')]} /></Box>;
    case 'shifts': return <Box label={`volunteer shifts, ${state}`}><ShiftScheduler initialShifts={empty ? [] : [SHIFT(1, '2099-05-02', true, 2), SHIFT(2, '2099-05-09', false, 0), SHIFT(3, '2020-05-02', false, 2)]} /></Box>;
    case 'volunteers': return <Box label={`volunteer leaderboard, ${state}`}><VolunteerRoster volunteers={empty ? [] : VOLS} /></Box>;
    case 'plan': return <Box label={`club plan card, ${state}`}><div style={{ maxWidth: 520 }}><ClubPlanCard title="Club plan" current={empty ? null : 'Club plan, to 31 March 2027'}>Invented example copy describing what the plan includes and how to ask for changes.</ClubPlanCard></div></Box>;
    case 'stripe': return <Box label={`Stripe card, ${empty ? 'not connected' : 'connected'}`}><div style={{ maxWidth: 520 }}><StripeConnectCard clubId="example" stripeAccount={empty ? null : ({ id: 's', club_id: 'example', stripe_account_id: 'acct_example', onboarding_complete: true, charges_enabled: true, payouts_enabled: false, details_submitted: true, country: 'GB', default_currency: 'gbp', created_at: '' } as ClubStripeAccount)} /></div></Box>;
    case 'subscription': return <Box label={`subscription card, ${empty ? 'free tier' : 'starter'}`}><div style={{ maxWidth: 760 }}><SubscriptionCard clubId="example" subscription={empty ? null : SUB} /></div></Box>;
    case 'onboarding': return <Box label="getting started checklist"><div style={{ maxWidth: 520 }}><OnboardingChecklist steps={STEPS} /></div></Box>;
    case 'join': return <Box label="join with code"><div style={{ maxWidth: 420 }}><JoinWithCode /></div></Box>;
    case 'dob': return <Box label={`date of birth confirmation, ${state}`}><DobConfirmList items={empty ? [] : DOB} confirmed={3} /></Box>;
    default: return null;
  }
}

export { FinancePreview, FixturesPreview };
