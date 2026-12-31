// Phase 05 preview: the real Today, Progress and Schedule presentation components with clearly labelled synthetic fixtures.
// TodayPlayer and PlayerProgress read the database on the server; their presentation is split into TodayView and ProgressView,
// which take every figure as a prop. The figures below are invented and are not measurements.
import type { ReactNode } from 'react';
import { TodayView } from '@/components/home/TodayPlayer';
import { ProgressView } from '@/components/home/PlayerProgress';
import { PlayerSchedule } from '@/components/home/PlayerSchedule';
import { HomeTabs, type HomeSeg } from '@/components/home/HomeTabs';
import { AppRouteSkeleton } from '@/components/layout/AppRouteSkeleton';
import { defaultOneFix, whyBullets } from '@/lib/coach/one-fix';
import { fixtures } from './fixtures';
import { HomeGreeting } from '@/components/home/HomeGreeting';
import { ROLE_PAGES } from '@/lib/nav/role-pages';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => (
  <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>
);

const card = { ...defaultOneFix('Front foot'), title: 'Land and hold the front foot', cue: 'Land and hold', drill: 'Ten slow shadow drives to a mark.' };
// One coherent story across Today, Progress and Schedule. Marks are on the real 0 to 100 Technique Mark scale. Three analysed sessions
// fall in the last seven days (28, 26 and 23 December), the latest mark of 72 is up 3 on the 69 before it, and nine clips are analysed in all.
// Same-kind marks for the batting drive are 64, 69 and 72. The 70 on 23 December is a bowling clip, so it stays out of that sparkline.
// The pose still is cleared product media and stands in for the frame of a clip; it is not a measurement.
const history = [
  { id: 'a', date: '28 Dec 2026', mark: 72, kind: 'Batting · drive · side-on', href: '/dev-preview/analysis-result' },
  { id: 'b', date: '26 Dec 2026', mark: 69, kind: 'Batting · drive · side-on', href: '/dev-preview/analysis-result' },
  { id: 'c', date: '23 Dec 2026', mark: 70, kind: 'Bowling · side-on', href: '/dev-preview/analysis-result' },
  { id: 'd', date: '16 Dec 2026', mark: 64, kind: 'Batting · drive · side-on', href: '/dev-preview/analysis-result' },
];
const populated = {
  firstName: 'Sample', weekday: 'Tuesday', thought: 'Watch the ball, not the bowler.',
  fix: { card, bullets: whyBullets(card, null), chips: ['Mark 72', 'Up 3 from last session'] },
  thumb: null, footage: 'unavailable' as const, poster: '/site/media/net-clip-pose.png',
  sessions: 3, scoresThisWeek: 85, nextUp: { title: 'Next match v Sample CC', detail: '2027-01-09', href: '/availability' },
  marks: [64, 69, 72],
  recent: history,
};
const pending = { ...populated, footage: 'pending' as const };
const empty = { ...populated, fix: null, footage: 'none' as const, poster: null, sessions: 0, scoresThisWeek: 0, nextUp: null, marks: [] as number[], recent: [] as typeof history };

export function TodayPreview({ state }: { state: 'populated' | 'empty' | 'pending' }) {
  const label = state === 'empty' ? 'first-time player, no clips yet' : state === 'pending' ? 'synthetic values; analysis still running' : 'synthetic values; analysis complete, footage unavailable';
  return <Box label={label}><HomeGreeting greeting="Good evening, Sample" role="player" pages={[ROLE_PAGES.player]} /><div className="pa"><TodayView {...(state === 'empty' ? empty : state === 'pending' ? pending : populated)} /></div></Box>;
}
export function ProgressPreview({ state }: { state: 'populated' | 'empty' }) {
  return (
    <Box label={state === 'empty' ? 'no analysed clips' : 'invented marks'}>
      <div className="pa">
        <ProgressView fixture
          mark={state === 'empty' ? null : { value: 72, delta: 3, fixLabel: 'Front foot' }}
          clipCount={state === 'empty' ? 0 : 9}
          sessions={state === 'empty' ? [] : history}
          marks={state === 'empty' ? [] : [64, 69, 72]} />
      </div>
    </Box>
  );
}
export function SchedulePreview({ state }: { state: 'populated' | 'empty' }) {
  return <Box label={state === 'empty' ? 'no fixtures' : 'invented fixtures'}><div className="pa"><PlayerSchedule fixtures={state === 'empty' ? [] : fixtures} /></div></Box>;
}
export function HomePreview({ initial = 'today' as HomeSeg }) {
  return (
    <Box label="Home with Today, Progress and Schedule fixtures">
      <HomeGreeting greeting="Good evening, Sample" role="player" pages={[ROLE_PAGES.player]} />
      <HomeTabs initial={initial}
        today={<TodayView {...populated} />}
        progress={<ProgressView fixture mark={{ value: 72, delta: 3, fixLabel: 'Front foot' }} clipCount={9} sessions={history} marks={[64, 69, 72]} />}
        schedule={<PlayerSchedule fixtures={fixtures} />} />
    </Box>
  );
}
export function StatesPreview() {
  return (
    <Box label="presentation of loading, empty and error states (the error panel shows wording only; it is not wired to a route)">
      <div className="pa" style={{ gap: 22 }}>
        <AppRouteSkeleton />
        <div className="pa-state" data-kind="empty"><h3>No clips yet</h3><p>Film one clip to get one clear fix.</p></div>
        <div className="pa-state" data-kind="error"><h3>This did not load</h3><p>Check your connection and try again.</p></div>
      </div>
    </Box>
  );
}
