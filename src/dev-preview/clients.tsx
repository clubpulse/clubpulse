'use client';
// Client wrappers that need hooks (a ref for the 3D replay, tab state). They still render the existing components.
import { useRef, useState, type ReactNode } from 'react';
import { ReplayViewer } from '@/components/replay/ReplayViewer';
import { StreakCard } from '@/components/dashboard/StreakCard';
import { OneFixCard } from '@/components/home/OneFixCard';
import { PlayerSchedule } from '@/components/home/PlayerSchedule';
import { HomeTabs } from '@/components/home/HomeTabs';
import { defaultOneFix } from '@/lib/coach/one-fix';
import { ReplayEmpty } from '@/components/replay/ReplayEmpty';
import { PitchMap as NetLabPitchMap, WagonWheel } from '@/components/analyse/NetLabDiagrams';
import { balls, fixtures, replayData } from './fixtures';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#C6FF1A', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => (
  <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>
);

export function Replay() {
  const pos = useRef(0);
  return <Box label="invented body points through a drive, real 3D ground"><ReplayViewer data={replayData} positionRef={pos} visible /></Box>;
}
export function Tabs() {
  const [n] = useState(0);
  void n;
  return (
    <Box label="Home tabs with fixture content">
      <HomeTabs initial="today"
        today={<OneFixCard fix={{ ...defaultOneFix('Front foot'), why: 'The front foot lands a little wide of the line.', cue: 'Land and hold', drill: 'Ten slow shadow drives to a mark.' }} bullets={['Front foot lands wide', 'Head stays still']} chips={['Batting', 'Drive']} thumb={null} />}
        progress={<div style={{ padding: 16 }}><StreakCard info={{ streakDay: 4, loggedToday: false, protectedToday: false, atRisk: true }} /></div>}
        schedule={<PlayerSchedule fixtures={fixtures} />} />
    </Box>
  );
}


export function EmptyReplay() {
  return <Box label="no replayable clip"><ReplayEmpty onGuide={() => {}} /></Box>;
}
export function NetLabDiagramsPreview() {
  return (
    <Box label="six invented balls"><div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
      <NetLabPitchMap balls={balls} hand="RHB" selected={null} onSelect={() => {}} />
      <WagonWheel balls={balls} hand="RHB" selected={null} onSelect={() => {}} />
    </div></Box>
  );
}
