'use client';
// Client wrappers that need hooks (a ref for the 3D replay, tab state). They still render the existing components.
import { useRef, useState, type ReactNode } from 'react';
import { ReplayViewer } from '@/components/replay/ReplayViewer';
import { ReplayEmpty } from '@/components/replay/ReplayEmpty';
import { PitchMap as NetLabPitchMap, WagonWheel } from '@/components/analyse/NetLabDiagrams';
import { NetLabReview } from '@/components/analyse/NetLabReview';
import type { NetLabBall, NetLabSession } from '@/lib/net-lab/model';
import { AnalysisResultView } from '@/components/analyse/AnalysisResultView';
import { balls, replayData, sidePose, SIZE, batMetrics, comparison, trend } from './fixtures';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => (
  <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>
);

export function Replay() {
  const pos = useRef(0);
  return <Box label="invented body points through a drive, real 3D ground"><ReplayViewer data={replayData} positionRef={pos} visible /></Box>;
}
export function EmptyReplay() {
  return <Box label="no replayable clip"><ReplayEmpty onGuide={() => {}} /></Box>;
}
export function NetLabDiagramsPreview() {
  return (
    <Box label="six invented balls"><div className="v8-nl v8-studio" style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', padding: 16 }}>
      <NetLabPitchMap balls={balls} hand="RHB" selected={null} onSelect={() => {}} />
      <WagonWheel balls={balls} hand="RHB" selected={null} onSelect={() => {}} />
    </div></Box>
  );
}

// A synthetic review session. Values are invented and are not measurements; speeds are labelled as estimates by the real component copy.
const reviewBalls: NetLabBall[] = balls.map((b, i) => ({
  ...b,
  label: `1.${i + 1}`,
  ballSpeedKph: 104 + ((i * 7) % 19),
  shotSpeedKph: b.wicket ? null : 62 + ((i * 11) % 38),
  lineLabel: b.line === 'off' ? 'Off stump' : b.line === 'middle' ? 'Middle stump' : b.line === 'leg' ? 'Leg stump' : b.line === 'wide_off' ? 'Wide outside off' : 'Down the leg side',
  lengthLabel: b.length === 'good' ? 'Good length' : b.length === 'full' ? 'Full' : b.length === 'yorker' ? 'Yorker' : 'Short',
  scoredRuns: (b.wicket ? 0 : [4, 1, 0, 2, 6, 1][i % 6]) as NetLabBall['scoredRuns'],
  projectedRuns: (b.wicket ? 0 : [4, 1, 0, 2, 6, 1][i % 6]) as NetLabBall['projectedRuns'],
  clipUrl: null,
  state: 'ready' as const,
}));
const reviewSession: NetLabSession = {
  id: 'synthetic', overs: '1', handedness: 'RHB', cameraEnd: 'bowler', startedAt: '2026-12-28T17:30:00Z', endsAt: null,
  balls: reviewBalls, full: false, fullReason: null,
  score: { runs: reviewBalls.reduce((n, b) => n + b.scoredRuns, 0), wickets: reviewBalls.filter((b) => b.wicket).length, overs: '1.0', runRate: '14.0', balls: reviewBalls.length },
};
export function NetLabReviewPreview() {
  const [selected, setSelected] = useState<string | null>(reviewBalls[1]?.id ?? null);
  return (
    <Box label="invented session of six balls; no network">
      <NetLabReview session={reviewSession} selected={selected} onSelect={setSelected} onRuns={() => {}} onWicket={() => {}} onRecordNext={() => {}} onSessions={() => {}} onRemove={() => {}} armed={null} />
    </Box>
  );
}

export function AnalysisResultPreview() {
  return (
    <Box label="invented clip, real figure and metric definitions; the live client renders the same component">
      <AnalysisResultView
        title="Front-foot drive" dateLabel="28 December 2026" mark={72} poster="/site/media/net-clip-pose.png" contactStill="/site/media/net-clip-pose.png" overlayStill={false} duration={2.4}
        phaseStills={[{ key: 'stance', label: 'Stance', src: '/site/media/net-clip-pose.png' }, { key: 'lift', label: 'Bat-lift', src: '/site/media/net-clip-pose.png' }, { key: 'contact', label: 'Contact', src: '/site/media/net-clip-pose.png' }]}
        moments={[{ key: 'set', label: 'Set-up', at: 0.3 }, { key: 'load', label: 'Backlift', at: 0.9 }, { key: 'contact', label: 'Contact', at: 1.4 }, { key: 'follow', label: 'Follow-through', at: 1.9 }]}
        pose={sidePose} poseSize={SIZE} metrics={batMetrics}
        focus={{ heading: 'Keep the head over the front knee', cue: 'Let the front knee bend as you step so your head stays over it at contact. Film another side-on drive to check.' }}
        measuredKey="contact" comparison={comparison} trend={trend} replayHref="/dev-preview/replay-3d" drillsHref="/dev-preview/academy-home"
        mode="batting" hand="right" view="side" shot="drive"
      />
    </Box>
  );
}
