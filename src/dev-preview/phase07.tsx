// Phase 07 preview fixtures: the existing Academy, Wellness and Community components with SYNTHETIC values.
// Nothing here is real data. No real people, clubs or lessons are invented; the lesson text is synthetic wording for layout only.
import type { ReactNode } from 'react';
import { AcademyHomeView } from '@/components/academy/v1/AcademyHome';
import { AcademyFrame, AnimatedTick, ComingSoon, LockNote, Mark } from '@/components/academy/v1/ui';
import { TheoryClient } from '@/components/academy/v1/TheoryClient';
import { featuredBite } from '@/lib/academy/cricket-iq';
import { CheckIn } from '@/components/wellness/v1/CheckIn';
import { SupportCard, WellnessFrame } from '@/components/wellness/v1/WellnessFrame';
import { TrendChart } from '@/components/wellness/TrendChart';
import { WellnessReportCard } from '@/components/wellness/WellnessReportCard';
import { Feed } from '@/components/community/Feed';
import { ClosedNotice } from '@/components/community/ui';
import { JuniorHold } from '@/components/community/JuniorHold';
import { Chat } from '@/components/community/Chat';
import { IqHub } from '@/components/academy/iq/IqHub';
import { IqBiteView } from '@/components/academy/iq/IqBite';
import { IQ_BITES } from '@/lib/academy/cricket-iq';
import { RoutineBuilder } from '@/components/wellness/v1/RoutineBuilder';
import { W } from '@/lib/wellness/v1';
import type { FeedPost } from '@/lib/community/service';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>;

const bite = featuredBite('2026-12-14');

export function AcademyHomePreview({ state }: { state: 'started' | 'new' | 'iq-done' }) {
  const levels = state === 'new'
    ? [{ key: 'foundation', unlocked: true, passed: 0, written: 20, total: 20 }, { key: 'club', unlocked: false, passed: 0, written: 0, total: 20 }, { key: 'performance', unlocked: false, passed: 0, written: 0, total: 20 }]
    : [{ key: 'foundation', unlocked: true, passed: 14, written: 20, total: 20 }, { key: 'club', unlocked: true, passed: 0, written: 6, total: 20 }, { key: 'performance', unlocked: false, passed: 0, written: 0, total: 20 }];
  return (
    <Box label={`Academy home, ${state}`}>
      <div data-p7-preview style={{ maxWidth: 720, margin: '0 auto' }}>
        <AcademyHomeView band="adult" levels={levels} next={{ id: 'sample-lesson' }} nextLabel="Foundation Batting 3" started={state !== 'new'} iqToday={bite} iqDone={state === 'iq-done'} />
      </div>
    </Box>
  );
}

const theory = {
  howItWorks: 'Watch the ball onto the bat, keep your head still, and play the drive along the ground towards the bowler.',
  whenToUse: 'Use the front-foot drive when the ball is full enough to reach with a stride, and the line is on or just outside off stump.',
  law: null,
  whatTheBestDo: 'They wait for the ball, keep the bat close to the pad, and finish with the face looking down the ground.',
  illustrationBrief: 'Side-on still of a front-foot drive at contact, head over the ball.',
  deeper: [],
  scenarios: [{ q: 'The ball is full and on off stump. Which shot fits?', a: 'A front-foot drive, played under the eyes with a still head.' }],
};

export function AcademyLessonPreview() {
  return (
    <Box label="lesson theory card, synthetic wording">
      <AcademyFrame title="Foundation Batting 3" back={{ href: '/academy', label: 'Academy' }} screen="A4">
        <TheoryClient lessonId="preview-only" theory={theory} alreadyDone />
      </AcademyFrame>
    </Box>
  );
}

export function AcademyStatesPreview() {
  return (
    <Box label="completion, locked and coming-soon states">
      <div style={{ maxWidth: 720, margin: '0 auto', display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}><AnimatedTick /><span><Mark done label="Theory done" /> <Mark done={false} label="Practical to do" /></span></div>
        <LockNote>Finish Foundation to unlock Club.</LockNote>
        <ComingSoon level="Performance" />
      </div>
    </Box>
  );
}

const days = Array.from({ length: 28 }, (_, i) => { const d = new Date(Date.UTC(2026, 10, 17 + i, 12)); return d.toISOString().slice(0, 10); });
const rows = days.filter((_, i) => i % 3 !== 2).map((date, i) => ({ date, sleep: i % 7 < 4 ? 4 : 3, mood: i % 6 < 4 ? 4 : 3, soreness: i % 9 < 3 ? 3 : 2, stress: i % 8 < 5 ? 3 : 4 }));

export function WellnessOverviewPreview({ state }: { state: 'checked-in' | 'empty' }) {
  return (
    <Box label={`Wellness overview, ${state}`}>
      <WellnessFrame current="overview">
        <div className="wellness-overview">
          <CheckIn junior={false} initial={state === 'checked-in' ? { sleep: 4, mood: 4, soreness: 2, stress: 3 } : null} />
          <TrendChart junior={false} days={days} rows={state === 'checked-in' ? rows : []} today="2026-12-14" />
          <WellnessReportCard junior={false} hasData={state === 'checked-in'} />
        </div>
        <SupportCard />
      </WellnessFrame>
    </Box>
  );
}

const posts: FeedPost[] = [
  { id: 'p1', body: 'Net session done. Working on getting side-on earlier.', createdAt: new Date(Date.now() - 3600_000).toISOString(), mine: false, held: false, author: { id: 'a1', name: 'Sample Player', club: 'Sample Club', junior: false }, likes: 4, liked: true, comments: 2 },
  { id: 'p2', body: 'Looking for a net partner on weekday evenings.', createdAt: new Date(Date.now() - 86_400_000).toISOString(), mine: false, held: false, author: { id: 'a2', name: 'Sample Coach', club: 'Sample Club', junior: false }, likes: 0, liked: false, comments: 0 },
  { id: 'p3', body: 'Held post for checking. Sample copy only.', createdAt: new Date(Date.now() - 172_800_000).toISOString(), mine: true, held: true, author: { id: 'a3', name: 'Sample Member', club: null, junior: false }, likes: 0, liked: false, comments: 0 },
];

export function CommunityFeedPreview({ state }: { state: 'populated' | 'empty' }) {
  return (
    <Box label={`Community feed, ${state}`}>
      <Feed posts={state === 'empty' ? [] : posts} scope="club" canFilter={{ miles: true, league: true, county: true }} viewerName="Sample Member" />
    </Box>
  );
}

export function CommunityClosedPreview() {
  return <Box label="community unavailable state"><ClosedNotice /></Box>;
}

export function AcademyIqPreview() {
  return (
    <Box label="Cricket IQ hub, synthetic progress">
      <div style={{ maxWidth: 680, margin: '0 auto', display: 'grid', gap: 14 }}>
        <h1 className="v8-h1">Cricket IQ</h1>
        <p style={{ margin: 0, color: '#3d4440' }}>Short reads on how the game works. One rule, one drill, one quick check.</p>
        <IqHub completed={[IQ_BITES[0].id]} assignments={[{ id: 'a1', biteId: IQ_BITES[1].id, note: 'Read this before Thursday nets.', coachName: 'Sample Coach' }]} />
      </div>
    </Box>
  );
}

export function AcademyIqBitePreview() {
  const bite = IQ_BITES[0];
  return (
    <Box label="Cricket IQ bite, synthetic layout of the real lesson">
      <div style={{ maxWidth: 680, margin: '0 auto', display: 'grid', gap: 14 }}>
        <h1 className="v8-h1">{bite.title}</h1>
        <IqBiteView bite={bite} alreadyDone={false} />
      </div>
    </Box>
  );
}

export function WellnessRoutinePreview() {
  return (
    <Box label="Wellness routine, empty starter">
      <WellnessFrame current="routine">
        <p style={{ margin: 0, color: '#3d4440' }}>{W.routine.intro}</p>
        <RoutineBuilder initialIds={[]} initialTicks={[]} />
      </WellnessFrame>
    </Box>
  );
}

export function CommunityJuniorPreview() {
  return <Box label="junior Community hold"><JuniorHold /></Box>;
}

export function CommunityChatPreview() {
  return (
    <Box label="community conversation, synthetic messages">
      <Chat
        connectionId="preview-only"
        personId="p2"
        personName="Sample Partner"
        messages={[
          { id: 'm1', body: 'Nets at 6 if you are free.', createdAt: '2026-12-29T17:00:00Z', mine: false },
          { id: 'm2', body: 'Yes. I will bring a spare bat.', createdAt: '2026-12-29T17:04:00Z', mine: true },
        ]}
      />
    </Box>
  );
}
