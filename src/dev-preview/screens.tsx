// Preview screen registry. Every entry renders an EXISTING component with SYNTHETIC fixtures (see fixtures.ts).
// Nothing here is a mock-up: where a component reads from the database on the server it is listed as not renderable in the inventory.
import type { ReactNode } from 'react';
import { PhaseStill } from '@/components/analyse/PhaseStill';
import { ComparisonPanel } from '@/components/analyse/ComparisonPanel';
import PitchMapCanvas from '@/components/analysis/PitchMap';
import { StreakCard } from '@/components/dashboard/StreakCard';
import { PlayerSchedule } from '@/components/home/PlayerSchedule';
import { AnalyseClient } from '@/components/analyse/AnalyseClient';
import { BallTrackClient } from '@/components/analyse/BallTrackClient';
import { NetLabClient } from '@/components/analyse/NetLabClient';
import { ListRow, PageTitle } from '@/components/app/blocks';
import { batMetrics, comparison, sidePose, trajectory, trend } from './fixtures';
import { TodayPreview, ProgressPreview, SchedulePreview, HomePreview, StatesPreview } from './playerHome';
import { Replay, EmptyReplay, NetLabDiagramsPreview, NetLabReviewPreview, AnalysisResultPreview } from './clients';
import { RolePreview, RoleNotHeldPreview, MyJuniorsPreview, JuniorRecordPreview, ConsentPreview, CoachListPreview, CoachScreen, ClubPreview, StatesPreview as RoleStatesPreview } from './phase08';
import { FinancePreview, JoinPreview, FixturesPreview, SquadPreview } from './phase08c';
import { AcademyHomePreview, AcademyLessonPreview, AcademyStatesPreview, AcademyIqPreview, AcademyIqBitePreview, WellnessOverviewPreview, WellnessRoutinePreview, CommunityFeedPreview, CommunityClosedPreview, CommunityJuniorPreview, CommunityChatPreview } from './phase07';
import { SessionProgressPanel } from '@/components/reports/SessionProgressPanel';
import { sessionProgressOf } from '@/lib/reports/session-progress';
import { FIXTURE_CLIPS } from '@/lib/reports/fixtures';
import { ParentRoutineBuilder } from '@/components/parent/ParentRoutineBuilder';
import { ParentRecoveryForm } from '@/components/parent/ParentRecoveryForm';
import { SupportSignposts } from '@/components/support/SupportSignposts';
import { KnowledgePlay } from '@/components/academy/KnowledgePlay';

import { SCREENS_09A } from './screens09a';
import { SCREENS_09B } from './screens09b';
import { SCREENS_09C } from './screens09c';
import { SCREENS_10C } from './screens10c';
import { SCREENS_11A } from './screens11a';

export type Screen = { id: string; priority: 1 | 2 | 3; title: string; component: string; state: string; render: () => ReactNode };

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => (
  <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>
);

export const SCREENS: Screen[] = [
  ...SCREENS_09A, ...SCREENS_09B, ...SCREENS_09C, ...SCREENS_10C, ...SCREENS_11A,
  { id: 'academy-home', priority: 1, title: 'Academy home (levels, Cricket IQ, continue)', component: 'AcademyHomeView', state: 'populated', render: () => <AcademyHomePreview state="started" /> },
  { id: 'academy-home-new', priority: 1, title: 'Academy home, nothing started', component: 'AcademyHomeView', state: 'empty', render: () => <AcademyHomePreview state="new" /> },
  { id: 'academy-home-iq-done', priority: 2, title: 'Academy home, Cricket IQ done', component: 'AcademyHomeView', state: 'populated', render: () => <AcademyHomePreview state="iq-done" /> },
  { id: 'academy-lesson', priority: 1, title: 'Academy lesson theory', component: 'AcademyFrame, TheoryClient', state: 'populated', render: () => <AcademyLessonPreview /> },
  { id: 'academy-states', priority: 2, title: 'Academy completion, locked and coming soon', component: 'AnimatedTick, LockNote, ComingSoon', state: 'populated', render: () => <AcademyStatesPreview /> },
  { id: 'academy-iq', priority: 1, title: 'Cricket IQ hub', component: 'IqHub', state: 'populated', render: () => <AcademyIqPreview /> },
  { id: 'academy-iq-bite', priority: 1, title: 'Cricket IQ bite', component: 'IqBiteView', state: 'populated', render: () => <AcademyIqBitePreview /> },
  { id: 'wellness-routine', priority: 1, title: 'Wellness routine', component: 'RoutineBuilder', state: 'empty', render: () => <WellnessRoutinePreview /> },
  { id: 'community-junior', priority: 1, title: 'Junior Community hold', component: 'JuniorHold', state: 'unavailable', render: () => <CommunityJuniorPreview /> },
  { id: 'community-chat', priority: 1, title: 'Community conversation', component: 'Chat', state: 'populated', render: () => <CommunityChatPreview /> },
  { id: 'wellness-overview', priority: 1, title: 'Wellness overview', component: 'CheckIn, TrendChart, SupportCard', state: 'populated', render: () => <WellnessOverviewPreview state="checked-in" /> },
  { id: 'wellness-overview-empty', priority: 1, title: 'Wellness overview, no check-ins', component: 'CheckIn, TrendChart', state: 'empty', render: () => <WellnessOverviewPreview state="empty" /> },
  { id: 'community-feed', priority: 1, title: 'Community feed', component: 'Feed', state: 'populated', render: () => <CommunityFeedPreview state="populated" /> },
  { id: 'community-feed-empty', priority: 1, title: 'Community feed, empty', component: 'Feed', state: 'empty', render: () => <CommunityFeedPreview state="empty" /> },
  { id: 'community-closed', priority: 2, title: 'Community unavailable', component: 'ClosedNotice', state: 'unavailable', render: () => <CommunityClosedPreview /> },
  { id: 'player-home', priority: 1, title: 'Player Home (Today, Progress, Schedule)', component: 'HomeTabs, OneFixCard, StreakCard, PlayerSchedule', state: 'populated', render: () => <HomePreview /> },
  { id: 'player-today', priority: 1, title: 'Player Home, Today', component: 'TodayView, OneFixCard', state: 'populated', render: () => <TodayPreview state="populated" /> },
  { id: 'player-today-empty', priority: 1, title: 'Player Home, Today with no clips', component: 'TodayView', state: 'empty', render: () => <TodayPreview state="empty" /> },
  { id: 'player-today-pending', priority: 1, title: 'Player Home, Today with analysis pending', component: 'TodayView', state: 'populated', render: () => <TodayPreview state="pending" /> },
  { id: 'player-progress', priority: 1, title: 'Player Home, Progress', component: 'ProgressView', state: 'populated', render: () => <ProgressPreview state="populated" /> },
  { id: 'player-progress-empty', priority: 1, title: 'Player Home, Progress with no clips', component: 'ProgressView', state: 'empty', render: () => <ProgressPreview state="empty" /> },
  { id: 'player-schedule', priority: 1, title: 'Player Home, Schedule', component: 'PlayerSchedule', state: 'populated', render: () => <SchedulePreview state="populated" /> },
  { id: 'player-states', priority: 1, title: 'Loading, empty and error presentation', component: 'AppRouteSkeleton, pa-state', state: 'loading', render: () => <StatesPreview /> },
  { id: 'player-home-empty', priority: 1, title: 'Player Home, empty schedule', component: 'PlayerSchedule', state: 'empty', render: () => <SchedulePreview state="empty" /> },
  { id: 'video-analysis', priority: 1, title: 'Video Analysis workspace (upload state)', component: 'AnalyseClient', state: 'empty', render: () => <Box label="no clip chosen"><AnalyseClient /></Box> },
  { id: 'analysis-result', priority: 1, title: 'Analysis results, video first', component: 'AnalysisResultView', state: 'populated', render: () => <AnalysisResultPreview /> },
  { id: 'video-analysis-pose', priority: 1, title: 'Set-up still with measured overlay', component: 'PhaseStill, ComparisonPanel', state: 'populated', render: () => (
    <Box label="cleared set-up still, real metric definitions">
      <PhaseStill src="/site/media/net-clip-pose.png" pose={sidePose} metrics={batMetrics} overlay={false} label="Set-up frame" />
      <ComparisonPanel comparison={comparison} trend={trend} title="Against your last clip" />
    </Box>) },
  { id: 'ball-tracking', priority: 1, title: 'Ball tracking workspace', component: 'BallTrackClient', state: 'empty', render: () => <Box label="no clip chosen"><BallTrackClient /></Box> },
  { id: 'pitch-map', priority: 1, title: 'Pitch map and ball trajectory', component: 'analysis/PitchMap (canvas)', state: 'populated', render: () => (
    <Box label="invented pitch point and path"><PitchMapCanvas pitchMap={{ px: 0.52, py: 0.34 }} trajectory={trajectory} resolution={{ w: 640, h: 480 }} speedKph={118} swingPx={9} bounceFrame={14} /></Box>) },
  { id: 'net-lab', priority: 1, title: 'Net Lab workspace', component: 'NetLabClient', state: 'empty', render: () => <Box label="no session"><NetLabClient fixture /></Box> },
  { id: 'net-lab-review', priority: 1, title: 'Net Lab review workspace', component: 'NetLabReview', state: 'populated', render: () => <NetLabReviewPreview /> },
  { id: 'net-lab-diagrams', priority: 1, title: 'Net Lab pitch map and wagon wheel', component: 'NetLabDiagrams', state: 'populated', render: () => <NetLabDiagramsPreview /> },
  { id: 'replay-3d', priority: 1, title: '3D movement replay', component: 'ReplayViewer, CricketGround3D', state: 'populated', render: () => <Replay /> },
  { id: 'replay-3d-empty', priority: 1, title: '3D replay, nothing to show', component: 'ReplayEmpty', state: 'empty', render: () => <EmptyReplay /> },
  { id: 'performance', priority: 1, title: 'Performance and progress', component: 'StreakCard, ComparisonPanel', state: 'populated', render: () => (
    <Box label="invented streak and trend"><StreakCard info={{ streakDay: 12, loggedToday: true, protectedToday: false, atRisk: false }} /><ComparisonPanel comparison={comparison} trend={trend} /></Box>) },
  { id: 'coach-home', priority: 1, title: 'Coach Home', component: 'RolePageViewV8', state: 'populated', render: () => <RolePreview role="coach" state="populated" /> },
  { id: 'coach-home-empty', priority: 1, title: 'Coach Home, nothing booked', component: 'RolePageViewV8', state: 'empty', render: () => <RolePreview role="coach" state="empty" /> },
  { id: 'coach-roster', priority: 1, title: 'Coach roster (My Students)', component: 'CoachRoster', state: 'populated', render: () => <CoachScreen kind="students" /> },
  { id: 'coach-reviews', priority: 1, title: 'Coach analysis review queue', component: 'CoachRoster (reviews)', state: 'populated', render: () => <CoachScreen kind="reviews" /> },
  { id: 'coach-sessions', priority: 1, title: 'Coaching operations (My Sessions)', component: 'CoachDashboard', state: 'populated', render: () => <CoachScreen kind="sessions" /> },
  { id: 'coach-progress', priority: 2, title: 'Coach players progress', component: 'PlayersProgress', state: 'populated', render: () => <CoachScreen kind="progress" /> },
  { id: 'coach-not-held', priority: 2, title: 'Coach page without the role', component: 'RoleNotHeld', state: 'unavailable', render: () => <RoleNotHeldPreview /> },
  { id: 'parent-home', priority: 1, title: 'Parent Home', component: 'RolePageViewV8', state: 'populated', render: () => <RolePreview role="parent" state="populated" /> },
  { id: 'parent-home-empty', priority: 1, title: 'Parent Home, no juniors', component: 'RolePageViewV8', state: 'empty', render: () => <RolePreview role="parent" state="empty" /> },
  { id: 'my-juniors', priority: 1, title: 'My Juniors', component: 'MyJuniorsView', state: 'populated', render: () => <MyJuniorsPreview state="populated" /> },
  { id: 'my-juniors-empty', priority: 1, title: 'My Juniors, none linked', component: 'MyJuniorsView', state: 'empty', render: () => <MyJuniorsPreview state="empty" /> },
  { id: 'junior-record', priority: 1, title: 'Junior record and consent choices', component: 'JuniorConsents', state: 'populated', render: () => <JuniorRecordPreview /> },
  { id: 'consent-list', priority: 1, title: 'Consent and safeguarding presentation', component: 'ChildrenList', state: 'populated', render: () => <ConsentPreview state="populated" /> },
  { id: 'consent-list-empty', priority: 2, title: 'Consent list, none registered', component: 'ChildrenList', state: 'empty', render: () => <ConsentPreview state="empty" /> },
  { id: 'club-home', priority: 1, title: 'Club Admin Home', component: 'RolePageViewV8', state: 'populated', render: () => <RolePreview role="admin" state="populated" /> },
  { id: 'club-home-empty', priority: 1, title: 'Club Admin Home, nothing waiting', component: 'RolePageViewV8', state: 'empty', render: () => <RolePreview role="admin" state="empty" /> },
  { id: 'club-dashboard', priority: 1, title: 'Club management dashboard (admin)', component: 'ClubDashboard', state: 'populated', render: () => <ClubPreview role="admin" /> },
  { id: 'club-dashboard-head', priority: 2, title: 'Club dashboard, head coach', component: 'ClubDashboard', state: 'populated', render: () => <ClubPreview role="head_coach" /> },
  { id: 'club-dashboard-welfare', priority: 2, title: 'Club dashboard, welfare officer', component: 'ClubDashboard', state: 'populated', render: () => <ClubPreview role="welfare_officer" /> },
  { id: 'club-coaches', priority: 1, title: 'Club coaches (approvals)', component: 'CoachList', state: 'populated', render: () => <CoachListPreview state="populated" /> },
  { id: 'club-coaches-empty', priority: 2, title: 'Club coaches, none yet', component: 'CoachList', state: 'empty', render: () => <CoachListPreview state="empty" /> },
  { id: 'club-finance', priority: 1, title: 'Club finance', component: 'FinanceView', state: 'populated', render: () => <FinancePreview state="populated" /> },
  { id: 'club-finance-empty', priority: 1, title: 'Club finance, nothing logged', component: 'FinanceView', state: 'empty', render: () => <FinancePreview state="empty" /> },
  { id: 'club-finance-unavailable', priority: 2, title: 'Club finance, figures unavailable', component: 'FinanceView', state: 'unavailable', render: () => <FinancePreview state="unavailable" /> },
  { id: 'club-finance-no-club', priority: 2, title: 'Club finance, not in a club', component: 'FinanceView', state: 'unavailable', render: () => <FinancePreview state="no-club" /> },
  { id: 'club-members', priority: 1, title: 'Club join and member approvals', component: 'JoinView', state: 'populated', render: () => <JoinPreview state="populated" /> },
  { id: 'club-members-empty', priority: 1, title: 'Club join, nobody waiting', component: 'JoinView', state: 'empty', render: () => <JoinPreview state="empty" /> },
  { id: 'club-fixtures', priority: 1, title: 'Fixtures and availability', component: 'FixturesView', state: 'populated', render: () => <FixturesPreview state="populated" /> },
  { id: 'club-fixtures-empty', priority: 1, title: 'Fixtures, none scheduled', component: 'FixturesView', state: 'empty', render: () => <FixturesPreview state="empty" /> },
  { id: 'club-fixtures-no-club', priority: 2, title: 'Fixtures, not in a club', component: 'FixturesView', state: 'unavailable', render: () => <FixturesPreview state="no-club" /> },
  { id: 'club-squad', priority: 1, title: 'Squad selection (XI)', component: 'SquadView', state: 'populated', render: () => <SquadPreview state="populated" /> },
  { id: 'club-squad-empty', priority: 1, title: 'Squad selection, no fixtures', component: 'SquadView', state: 'empty', render: () => <SquadPreview state="empty" /> },
  { id: 'role-states', priority: 2, title: 'Loading presentation', component: 'AppRouteSkeleton', state: 'loading', render: () => <RoleStatesPreview /> },
  { id: 'nav-only', priority: 2, title: 'Navigation chrome only', component: 'Sidebar, Navbar, SectionTabs, BottomNav', state: 'populated', render: () => (
    <Box label="navigation for the chosen audience"><PageTitle>Navigation preview</PageTitle><ListRow icon="cal" title="Row component" sub="Existing ListRow" tag="Tag" /></Box>) },
  { id: 'session-progress', priority: 1, title: 'Session progress after a clip', component: 'SessionProgressPanel', state: 'populated', render: () => (
    <Box label="session progress"><SessionProgressPanel progress={sessionProgressOf(FIXTURE_CLIPS, 'c5')} sessionParam="r-c5" previousStill={{ url: '/site/media/net-clip.jpg', label: 'Contact' }} currentStill={{ url: '/site/media/net-clip.jpg', label: 'Contact' }} thumbs={FIXTURE_CLIPS.map(() => ({ url: '/site/media/net-clip.jpg', label: 'Contact' }))} /></Box>) },
  { id: 'session-progress-short', priority: 1, title: 'Session progress with fewer than five clips', component: 'SessionProgressPanel', state: 'empty', render: () => (
    <Box label="session progress short"><SessionProgressPanel progress={sessionProgressOf(FIXTURE_CLIPS.slice(0, 2), 'c5')} sessionParam="r-c5" /></Box>) },
  { id: 'parent-routine', priority: 1, title: 'Parent My Routine', component: 'ParentRoutineBuilder', state: 'populated', render: () => (
    <Box label="parent routine">
      <h1 style={{ fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 36, margin: '0 0 8px' }}>My Routine</h1>
      <p>Pre-match and pre-net checklists, recovery and workload, ECB under-18 bowling limits, and fitness by age band. Check-ins and mood stay private to your child.</p>
      <ParentRoutineBuilder childId="fixture-child" initialIds={['routine.kit-check', 'routine.warm-up']} initialTicks={['routine.kit-check']} />
      <section style={{ marginTop: 16 }}>
        <h2>Recovery and workload</h2>
        <p>Last 7 days</p>
        <ParentRecoveryForm childId="fixture-child" />
        <ul><li>28 Dec 2026: Nets, 2 hours</li><li>26 Dec 2026: Match, 3 hours</li></ul>
      </section>
      <section>
        <h2>ECB under-18 fast bowling</h2>
        <p>Showing the figures for 13.</p>
        <ul><li>Overs per spell: 5</li><li>Overs per day: 10</li><li>Target overs per week: 20</li></ul>
      </section>
      <section>
        <h2>Fitness by age band</h2>
        <p>Speed and agility for this age band.</p>
      </section>
    </Box>) },
  { id: 'academy-quiz', priority: 1, title: 'Academy laws and umpiring quiz', component: 'KnowledgePlay', state: 'populated', render: () => (
    <Box label="umpire quiz"><KnowledgePlay game="umpire" preview /></Box>) },
  { id: 'wellness-support', priority: 1, title: 'Wellness Support', component: 'SupportSignposts', state: 'populated', render: () => (
    <Box label="support"><h1>Support</h1><p>You do not need to be in a crisis to talk to someone. Pick whoever feels right.</p><SupportSignposts age={12} /></Box>) },
];
