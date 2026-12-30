// Phase 08A preview: the real Coach, Parent and Club administrator presentation components with clearly labelled SYNTHETIC fixtures.
// Nothing here is real data. No real people or clubs: every name is a placeholder, and the club is "Example Cricket Club".
// Server components that read the database are split into pure views (RolePageView, MyJuniorsView) which take every value as a prop.
import type { ReactNode } from 'react';
import { RoleNotHeld } from '@/components/roles/RolePageView';
import { RolePageViewV8 } from '@/components/roles/RolePageViewV8';
import { ROLE_PAGES, roleTools, rolePagesFor, type PageRole } from '@/lib/nav/role-pages';
import type { RoleData } from '@/lib/roles/data';
import { MyJuniorsView } from '@/components/parent/MyJuniorsView';
import ChildrenList from '@/components/club/ChildrenList';
import { CoachList } from '@/components/club/CoachList';
import { JuniorConsents } from '@/components/community/JuniorForms';
import { CoachRoster } from '@/components/coach/CoachRoster';
import { CoachDashboard } from '@/components/coaching/CoachDashboard';
import { PlayersProgress } from '@/components/coaching/PlayersProgress';
import { ClubDashboard } from '@/components/club-dashboard/ClubDashboard';
import { loadClubDashboard } from '@/lib/club-dashboard/loaders';
import { AppRouteSkeleton } from '@/components/layout/AppRouteSkeleton';
import type { ChildWithConsents } from '@/lib/types/parent';
import type { CoachWithProfile } from '@/lib/admin/coach-service';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>;

const DATA: Record<'coach' | 'parent' | 'admin', RoleData> = {
  coach: {
    stats: [
      { label: 'Players', value: 14, hint: 'On your roster' },
      { label: 'Sessions this week', value: 5, hint: 'Booked and confirmed' },
      { label: 'Clips to review', value: 3, hint: 'Waiting for your notes' },
      { label: 'Next session', text: 'Tue 18:00', hint: 'Indoor nets' },
    ],
    next: { eyebrow: 'Next up', title: 'One-to-one with Sample Player', detail: 'Tuesday 18:00 at the indoor nets', href: '/coaching', cta: 'Open my sessions' },
    nothingNext: { title: 'No sessions booked', detail: 'Open your availability so players can book.', href: '/coaching', cta: 'Set availability' },
    listTitle: 'Clips waiting for review',
    rows: [
      { title: 'Sample Player A', detail: 'Front-foot drive, uploaded Sunday', badge: 'Pending', href: '/form-guide' },
      { title: 'Sample Player B', detail: 'Pace bowling action, uploaded Saturday', badge: 'Pending', href: '/form-guide' },
      { title: 'Sample Player C', detail: 'Reviewed on Friday', badge: 'Done', href: '/form-guide' },
    ],
    empty: 'No clips are waiting for you.',
    action: { label: 'Open my sessions', href: '/coaching' },
  },
  parent: {
    stats: [
      { label: 'Juniors', value: 2, hint: 'Linked to you' },
      { label: 'Consents to review', value: 1, hint: 'One needs your decision' },
      { label: 'Sessions this week', value: 3, hint: 'Across your juniors' },
      { label: 'Messages', value: 0, hint: 'Nothing new' },
    ],
    next: { eyebrow: 'Needs your attention', title: 'Photo and video consent', detail: 'Sample Junior B has no decision recorded.', href: '/parent/juniors', cta: 'Review consents' },
    nothingNext: { title: 'Nothing waiting', detail: 'Your juniors are up to date.', href: '/parent/juniors', cta: 'Open My Juniors' },
    listTitle: 'My juniors',
    rows: [
      { title: 'Sample Junior A', detail: 'Linked · Consent given', badge: 'Up to date', href: '/parent/juniors' },
      { title: 'Sample Junior B', detail: 'Linked · Consent needed', badge: 'Action', href: '/parent/juniors' },
    ],
    empty: 'No linked juniors yet. Children you register with your club will appear here.',
    action: { label: 'Open My Juniors', href: '/parent/juniors' },
  },
  admin: {
    stats: [
      { label: 'Members', value: 86, hint: 'Active this season' },
      { label: 'Coaches', value: 6, hint: 'One awaiting approval' },
      { label: 'Approvals', value: 4, hint: 'Waiting for you' },
      { label: 'Sessions this week', value: 9, hint: 'Across all squads' },
    ],
    next: { eyebrow: 'Waiting for you', title: 'One coach to approve', detail: 'Review the coach profile and approve or decline.', href: '/club-admin', cta: 'Open approvals' },
    nothingNext: { title: 'Nothing waiting', detail: 'No approvals are open.', href: '/club-admin', cta: 'Open club management' },
    listTitle: 'Latest approvals',
    rows: [
      { title: 'Sample Coach D', detail: 'Coach profile', badge: 'Pending', href: '/club-admin' },
      { title: 'Sample Member E', detail: 'Membership request', badge: 'Pending', href: '/club-admin' },
    ],
    empty: 'Nothing is waiting for approval.',
    action: { label: 'Open club management', href: '/club-admin' },
  },
};
const EMPTY: Record<'coach' | 'parent' | 'admin', RoleData> = {
  coach: { ...DATA.coach, stats: DATA.coach.stats.map((s) => ({ ...s, value: s.value !== undefined ? 0 : undefined, text: s.text ? 'None' : undefined, hint: 'Nothing yet' })), next: null, rows: [] },
  parent: { ...DATA.parent, stats: DATA.parent.stats.map((s) => ({ ...s, value: 0, hint: 'Nothing yet' })), next: null, rows: [] },
  admin: { ...DATA.admin, stats: DATA.admin.stats.map((s) => ({ ...s, value: 0, hint: 'Nothing yet' })), next: null, rows: [] },
};

export function RolePreview({ role, state }: { role: 'coach' | 'parent' | 'admin'; state: 'populated' | 'empty' }) {
  const audience = { roles: ['player', 'coach', 'parent'] as ('player' | 'coach' | 'parent')[], junior: false, admin: true };
  const tools = roleTools(role as PageRole, audience);
  return (
    <Box label={`${role} home, ${state}`}>
      <RolePageViewV8 page={ROLE_PAGES[role]} pages={rolePagesFor(audience)} name="Sample" data={state === 'empty' ? EMPTY[role] : DATA[role]} tools={tools} />
    </Box>
  );
}

export function RoleNotHeldPreview() {
  return <Box label="a person who does not hold the role"><RoleNotHeld page={ROLE_PAGES.coach} /></Box>;
}

const JUNIORS = [
  { id: 'sample-a', full_name: 'Sample Junior A', link_verified: true, consent_given: true, relationship: 'Parent' },
  { id: 'sample-b', full_name: 'Sample Junior B', link_verified: true, consent_given: false, relationship: 'Guardian' },
  { id: 'sample-c', full_name: 'Sample Junior C', link_verified: false, consent_given: false, relationship: 'Parent' },
];
export function MyJuniorsPreview({ state }: { state: 'populated' | 'empty' }) {
  return <Box label={`My Juniors, ${state}`}><MyJuniorsView juniors={state === 'empty' ? [] : JUNIORS} /></Box>;
}

export function JuniorRecordPreview() {
  const card = { background: '#111936', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: 20 };
  return (
    <Box label="a junior record and consent choices, invented details">
      <div style={{ maxWidth: 680, margin: '0 auto', fontFamily: "'Inter', sans-serif" }}>
        <p><span style={{ color: '#10251E' }}>My Juniors</span></p>
        <h1 style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, marginBottom: 4 }}>Sample Junior B</h1>
        <p style={{ marginTop: 0, opacity: 0.75 }}>Linked · Guardian</p>
        <div style={card}>
          <p><strong>Date of birth.</strong> 1 March 2013</p>
          <p><strong>Emergency contact.</strong> Sample Contact · 07000 000000</p>
          <p style={{ marginBottom: 0 }}><strong>Medical notes.</strong> Not given</p>
        </div>
        <h2 style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontSize: 20 }}>Consents</h2>
        <p style={{ opacity: 0.75 }}>You can give or withdraw each one. The club sees the latest choice.</p>
        <JuniorConsents childId="sample-b" initial={{ general_participation: 'granted', data_processing: 'granted', photo_video: 'withdrawn' }} />
      </div>
    </Box>
  );
}

const now = '2026-01-01T00:00:00Z';
const child = (id: string, first: string, dob: string, granted: string[], withdrawn: string[], verified: boolean): ChildWithConsents => ({
  id, club_id: 'example', first_name: first, last_name: 'Sample', date_of_birth: dob, gender: null, medical_notes: null,
  emergency_contact_name: 'Sample Contact', emergency_contact_phone: '07000 000000', photo_consent: false, data_consent: true, created_at: now, updated_at: now,
  consents: [...granted.map((t) => ({ child_id: id, consent_type: t, action: 'granted', parent_id: 'p', created_at: now })), ...withdrawn.map((t) => ({ child_id: id, consent_type: t, action: 'withdrawn', parent_id: 'p', created_at: now }))],
  links: [{ id: `l-${id}`, parent_id: 'p', child_id: id, relationship: 'parent', is_primary: true, verified_at: verified ? now : null, verified_by: null, created_at: now, parent_name: 'Sample Parent', parent_email: 'sample@example.test' }],
  linked_account: null,
}) as unknown as ChildWithConsents;

export function ConsentPreview({ state }: { state: 'populated' | 'empty' }) {
  const kids = state === 'empty' ? [] : [
    { ...child('c1', 'Sample Junior A', '2014-05-03', ['general_participation', 'photo_video', 'data_processing', 'medical_treatment', 'travel', 'social_media', 'coaching_observation'], [], true), last_name: '' },
    { ...child('c2', 'Sample Junior B', '2012-11-20', ['general_participation'], [], false), last_name: '' },
  ];
  return <Box label={`consent and safeguarding list, ${state}`}><div style={{ maxWidth: 760 }}><ChildrenList initialChildren={kids} />{state === 'populated' && <PreOpen />}</div></Box>;
}
// The list opens a record on click; the capture script clicks the first row, so nothing else is needed here.
function PreOpen() { return null; }

const coach = (id: string, name: string, approved: boolean, n: number): CoachWithProfile => ({
  id, user_id: `u-${id}`, club_id: 'example', bio: null, specialisations: ['Batting', 'Pace bowling'], experience_years: 6, hourly_rate_scores: 40, is_approved: approved,
  approved_at: approved ? now : null, approved_by: null, is_visible: true, max_sessions_per_week: 10, total_sessions: n, total_ratings: 4, avg_rating: 4.5, created_at: now, updated_at: now,
  full_name: name, display_name: null, certifications_count: 2, pending_bookings: approved ? 1 : 0,
}) as unknown as CoachWithProfile;
export function CoachListPreview({ state }: { state: 'populated' | 'empty' }) {
  const list = state === 'empty' ? [] : [coach('k1', 'Sample Coach D', false, 0), coach('k2', 'Sample Coach F', true, 42), coach('k3', 'Sample Coach G', true, 17)];
  return <Box label={`club coaches, ${state}`}><div style={{ maxWidth: 760 }}><CoachList clubId="example" coaches={list} /></div></Box>;
}

const STUDENTS = {
  access: 'full' as const,
  students: [
    { id: 's1', name: 'Sample Player A', junior: false, sessions: 6, lastSession: '2026-12-20', mark: 72, fix: 'Hold the front arm through contact', blocked: false },
    { id: 's2', name: 'Sample Player B', junior: true, sessions: 2, lastSession: '2026-12-18', mark: null, fix: null, blocked: false },
    { id: 's3', name: 'Sample Player C', junior: false, sessions: 3, lastSession: '2026-12-12', mark: 64, fix: 'Watch the ball onto the bat', blocked: false },
  ],
};

const SESSIONS = {
  access: 'full' as const,
  today: '2026-12-29',
  sessions: [
    { id: 'b1', date: '2026-12-30', time: '18:00:00', status: 'confirmed', paid: 0, title: 'One-to-one', player: 'Sample Player A', junior: false },
    { id: 'b2', date: '2026-12-31', time: '17:00:00', status: 'pending', paid: 0, title: 'One-to-one', player: 'Sample Player B', junior: true },
    { id: 'b3', date: '2026-12-20', time: '18:00:00', status: 'completed', paid: 40, title: 'One-to-one', player: 'Sample Player C', junior: false },
  ],
};

export function CoachScreen({ kind }: { kind: 'students' | 'reviews' | 'sessions' | 'progress' }) {
  return (
    <Box label={`coach ${kind}, synthetic roster and sessions`}>
      <div style={{ maxWidth: 760 }}>
        {kind === 'students' && <CoachRoster mode="students" fixture={STUDENTS} />}
        {kind === 'reviews' && <CoachRoster mode="reviews" fixture={STUDENTS} />}
        {kind === 'sessions' && <CoachDashboard fixture={SESSIONS} />}
        {kind === 'progress' && <PlayersProgress fixture={[{ id: 's1', name: 'Sample Player A', sessions: 6 }, { id: 's2', name: 'Sample Player B', sessions: 2 }]} />}
      </div>
    </Box>
  );
}

export function ClubPreview({ role }: { role: 'admin' | 'head_coach' | 'age_group_coach' | 'welfare_officer' }) {
  return <Box label={`club dashboard, ${role}: the EXAMPLE_CLUB fixture`}><ClubDashboard view={loadClubDashboard(role)} allowed={['admin']} showSwitcher={false} /></Box>;
}

export function StatesPreview() {
  return <Box label="loading presentation"><AppRouteSkeleton /></Box>;
}
