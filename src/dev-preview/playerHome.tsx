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

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#C6FF1A', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => (
  <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>
);

const card = { ...defaultOneFix('Front foot'), title: 'Land and hold the front foot', cue: 'Land and hold', drill: 'Ten slow shadow drives to a mark.' };
const populated = {
  firstName: 'Sample', weekday: 'Monday', thought: 'Watch the ball, not the bowler.',
  fix: { card, bullets: whyBullets(card, null), chips: ['Mark 72', 'Up 3'] },
  thumb: null, sessions: 3, scoresThisWeek: 120, nextUp: { title: 'Next match v Sample CC', detail: '2026-05-02', href: '/availability' },
};
const empty = { ...populated, fix: null, sessions: 0, scoresThisWeek: 0, nextUp: null };

export function TodayPreview({ state }: { state: 'populated' | 'empty' }) {
  return <Box label={state === 'empty' ? 'no clips yet' : 'invented fix and numbers; no clip, so the tile fallback shows'}><div className="pa"><TodayView {...(state === 'empty' ? empty : populated)} /></div></Box>;
}
export function ProgressPreview({ state }: { state: 'populated' | 'empty' }) {
  return (
    <Box label={state === 'empty' ? 'no analysed clips' : 'invented marks'}>
      <div className="pa">
        <ProgressView fixture
          mark={state === 'empty' ? null : { value: 72, delta: 3, fixLabel: 'Front foot' }}
          clipCount={state === 'empty' ? 0 : 9}
          sessions={state === 'empty' ? [] : [{ id: 'a', date: '21 Dec', mark: 72 }, { id: 'b', date: '17 Dec', mark: 69 }, { id: 'c', date: '12 Dec', mark: 70 }, { id: 'd', date: '6 Dec', mark: 64 }]} />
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
      <HomeTabs initial={initial}
        today={<TodayView {...populated} />}
        progress={<ProgressView fixture mark={{ value: 72, delta: 3, fixLabel: 'Front foot' }} clipCount={9} sessions={[{ id: 'a', date: '21 Dec', mark: 72 }, { id: 'b', date: '17 Dec', mark: 69 }, { id: 'c', date: '12 Dec', mark: 70 }]} />}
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
