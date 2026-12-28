// Preview screen registry. Every entry renders an EXISTING component with SYNTHETIC fixtures (see fixtures.ts).
// Nothing here is a mock-up: where a component reads from the database on the server it is listed as not renderable in the inventory.
import type { ReactNode } from 'react';
import { PoseFigure } from '@/components/analyse/PoseFigure';
import { ComparisonPanel } from '@/components/analyse/ComparisonPanel';
import PitchMapCanvas from '@/components/analysis/PitchMap';
import { StreakCard } from '@/components/dashboard/StreakCard';
import { PlayerSchedule } from '@/components/home/PlayerSchedule';
import { AnalyseClient } from '@/components/analyse/AnalyseClient';
import { BallTrackClient } from '@/components/analyse/BallTrackClient';
import { NetLabClient } from '@/components/analyse/NetLabClient';
import { ListRow, PageTitle } from '@/components/app/blocks';
import { batMetrics, comparison, sidePose, trajectory, trend, SIZE } from './fixtures';
import { TodayPreview, ProgressPreview, SchedulePreview, HomePreview, StatesPreview } from './playerHome';
import { Replay, EmptyReplay, NetLabDiagramsPreview } from './clients';
import { AcademyHomePreview, AcademyLessonPreview, AcademyStatesPreview, WellnessOverviewPreview, CommunityFeedPreview, CommunityClosedPreview } from './phase07';

export type Screen = { id: string; priority: 1 | 2 | 3; title: string; component: string; state: string; render: () => ReactNode };

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#C6FF1A', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => (
  <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>
);

export const SCREENS: Screen[] = [
  { id: 'academy-home', priority: 1, title: 'Academy home (levels, Cricket IQ, continue)', component: 'AcademyHomeView', state: 'populated', render: () => <AcademyHomePreview state="started" /> },
  { id: 'academy-home-new', priority: 1, title: 'Academy home, nothing started', component: 'AcademyHomeView', state: 'empty', render: () => <AcademyHomePreview state="new" /> },
  { id: 'academy-home-iq-done', priority: 2, title: 'Academy home, Cricket IQ done', component: 'AcademyHomeView', state: 'populated', render: () => <AcademyHomePreview state="iq-done" /> },
  { id: 'academy-lesson', priority: 1, title: 'Academy lesson theory', component: 'AcademyFrame, TheoryClient', state: 'populated', render: () => <AcademyLessonPreview /> },
  { id: 'academy-states', priority: 2, title: 'Academy completion, locked and coming soon', component: 'AnimatedTick, LockNote, ComingSoon', state: 'populated', render: () => <AcademyStatesPreview /> },
  { id: 'wellness-overview', priority: 1, title: 'Wellness overview', component: 'CheckIn, TrendChart, SupportCard', state: 'populated', render: () => <WellnessOverviewPreview state="checked-in" /> },
  { id: 'wellness-overview-empty', priority: 1, title: 'Wellness overview, no check-ins', component: 'CheckIn, TrendChart', state: 'empty', render: () => <WellnessOverviewPreview state="empty" /> },
  { id: 'community-feed', priority: 1, title: 'Community feed', component: 'Feed', state: 'populated', render: () => <CommunityFeedPreview state="populated" /> },
  { id: 'community-feed-empty', priority: 1, title: 'Community feed, empty', component: 'Feed', state: 'empty', render: () => <CommunityFeedPreview state="empty" /> },
  { id: 'community-closed', priority: 2, title: 'Community unavailable', component: 'ClosedNotice', state: 'unavailable', render: () => <CommunityClosedPreview /> },
  { id: 'player-home', priority: 1, title: 'Player Home (Today, Progress, Schedule)', component: 'HomeTabs, OneFixCard, StreakCard, PlayerSchedule', state: 'populated', render: () => <HomePreview /> },
  { id: 'player-today', priority: 1, title: 'Player Home, Today', component: 'TodayView, OneFixCard', state: 'populated', render: () => <TodayPreview state="populated" /> },
  { id: 'player-today-empty', priority: 1, title: 'Player Home, Today with no clips', component: 'TodayView', state: 'empty', render: () => <TodayPreview state="empty" /> },
  { id: 'player-progress', priority: 1, title: 'Player Home, Progress', component: 'ProgressView', state: 'populated', render: () => <ProgressPreview state="populated" /> },
  { id: 'player-progress-empty', priority: 1, title: 'Player Home, Progress with no clips', component: 'ProgressView', state: 'empty', render: () => <ProgressPreview state="empty" /> },
  { id: 'player-schedule', priority: 1, title: 'Player Home, Schedule', component: 'PlayerSchedule', state: 'populated', render: () => <SchedulePreview state="populated" /> },
  { id: 'player-states', priority: 1, title: 'Loading, empty and error presentation', component: 'AppRouteSkeleton, pa-state', state: 'loading', render: () => <StatesPreview /> },
  { id: 'player-home-empty', priority: 1, title: 'Player Home, empty schedule', component: 'PlayerSchedule', state: 'empty', render: () => <SchedulePreview state="empty" /> },
  { id: 'video-analysis', priority: 1, title: 'Video Analysis workspace (upload state)', component: 'AnalyseClient', state: 'empty', render: () => <Box label="no clip chosen"><AnalyseClient /></Box> },
  { id: 'video-analysis-pose', priority: 1, title: 'Biomechanics figure with measured angles', component: 'PoseFigure, ComparisonPanel', state: 'populated', render: () => (
    <Box label="invented stance landmarks, real metric definitions">
      <PoseFigure pose={sidePose} width={SIZE[0]} height={SIZE[1]} metrics={batMetrics} mode="batting" hand="right" view="side" size={420} label="Contact" />
      <ComparisonPanel comparison={comparison} trend={trend} title="Against your last clip" />
    </Box>) },
  { id: 'ball-tracking', priority: 1, title: 'Ball tracking workspace', component: 'BallTrackClient', state: 'empty', render: () => <Box label="no clip chosen"><BallTrackClient /></Box> },
  { id: 'pitch-map', priority: 1, title: 'Pitch map and ball trajectory', component: 'analysis/PitchMap (canvas)', state: 'populated', render: () => (
    <Box label="invented pitch point and path"><PitchMapCanvas pitchMap={{ px: 0.52, py: 0.34 }} trajectory={trajectory} resolution={{ w: 640, h: 480 }} speedKph={118} swingPx={9} bounceFrame={14} /></Box>) },
  { id: 'net-lab', priority: 1, title: 'Net Lab workspace', component: 'NetLabClient', state: 'empty', render: () => <Box label="no session"><NetLabClient /></Box> },
  { id: 'net-lab-diagrams', priority: 1, title: 'Net Lab pitch map and wagon wheel', component: 'NetLabDiagrams', state: 'populated', render: () => <NetLabDiagramsPreview /> },
  { id: 'replay-3d', priority: 1, title: '3D movement replay', component: 'ReplayViewer, CricketGround3D', state: 'populated', render: () => <Replay /> },
  { id: 'replay-3d-empty', priority: 1, title: '3D replay, nothing to show', component: 'ReplayEmpty', state: 'empty', render: () => <EmptyReplay /> },
  { id: 'performance', priority: 1, title: 'Performance and progress', component: 'StreakCard, ComparisonPanel', state: 'populated', render: () => (
    <Box label="invented streak and trend"><StreakCard info={{ streakDay: 12, loggedToday: true, protectedToday: false, atRisk: false }} /><ComparisonPanel comparison={comparison} trend={trend} /></Box>) },
  { id: 'nav-only', priority: 2, title: 'Navigation chrome only', component: 'Sidebar, Navbar, SectionTabs, BottomNav', state: 'populated', render: () => (
    <Box label="navigation for the chosen audience"><PageTitle>Navigation preview</PageTitle><ListRow icon="cal" title="Row component" sub="Existing ListRow" tag="Tag" /></Box>) },
];
