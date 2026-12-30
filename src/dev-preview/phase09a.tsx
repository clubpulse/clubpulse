// Phase 09A preview: real Coach AI, observation, inbox and account components with clearly labelled SYNTHETIC fixtures.
// Nothing here is real data. Names are placeholders; no real club or person is named.
import type { ReactNode } from 'react';
import { CoachView } from '@/components/phase09a/CoachView';
import { CoachingInsightsView } from '@/components/phase09a/CoachingInsightsView';
import { PreviewComposer, PreviewAccountForm } from './phase09a-client';
import { InboxView } from '@/components/community/InboxView';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';
import type { CoachingInsight } from '@/lib/types/coaching-insights';
import type { NotificationRow } from '@/lib/community/notify';

const Label = ({ children }: { children: ReactNode }) => (
  <p style={{ margin: '0 0 8px', fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: '#10251E', fontFamily: 'Inter, sans-serif' }}>Synthetic fixture: {children}</p>
);
const Box = ({ label, children }: { label: string; children: ReactNode }) => <section style={{ padding: 16 }}><Label>{label}</Label>{children}</section>;

const CONVO = [
  { role: 'user' as const, content: 'How can I score more runs this season?' },
  { role: 'assistant' as const, content: 'Your recent innings show most dismissals come in the first ten balls against the new ball.\n\nFor the next three sessions:\n1. Face 30 balls a session on a good length outside off stump and leave the ones you cannot score from.\n2. Take your stance a fraction later so your head is still at release.\n3. Set a first-ten-balls target of rotating the strike, not boundaries.' },
  { role: 'user' as const, content: 'What about playing spin?' },
];

export function CoachPreview({ state }: { state: 'empty' | 'conversation' | 'thinking' | 'unavailable' }) {
  const messages = state === 'empty' ? [] : state === 'unavailable' ? CONVO.slice(0, 2) : CONVO;
  return (
    <Box label={`Coach AI, ${state}`}>
      <CoachView
        messages={messages}
        sending={state === 'thinking'}
        notice={state === 'unavailable' ? 'The coach is unavailable right now' : undefined}
        composer={<PreviewComposer disabled={state === 'thinking'} />}
      />
    </Box>
  );
}

const ins = (i: number, type: CoachingInsight['insight_type'], finding: string, rec: string, ack: boolean): CoachingInsight => ({
  id: `i${i}`, player_id: 'example', insight_type: type, finding, recommendation: rec, acknowledged: ack, generated_at: `2026-12-2${i}T10:00:00Z`,
} as CoachingInsight);

export function InsightsPreview({ state }: { state: 'populated' | 'empty' }) {
  const items = state === 'empty' ? [] : [
    ins(3, 'strength', 'Your front-foot drive is landing consistently through the covers.', 'Keep the same head position when the ball is fuller.', false),
    ins(2, 'focus_area', 'Your bat comes down late against short deliveries.', 'Practise a shorter backlift against the bowling machine for ten balls.', false),
    ins(1, 'trend', 'Your average strike rate has risen over the last four innings.', 'Hold this tempo in the first ten overs.', true),
  ];
  return <Box label={`coaching observations, ${state}`}><CoachingInsightsView insights={items} saving={null} /></Box>;
}

const n = (i: number, kind: NotificationRow['kind'], title: string, body: string | null, read: boolean, at: string): NotificationRow => ({ id: `n${i}`, kind, title, body, data: {}, read, createdAt: at });

export function InboxPreview({ state }: { state: 'populated' | 'empty' | 'all-read' }) {
  if (state === 'empty') return <Box label="inbox, nothing yet"><InboxView threads={[]} items={[]} unread={0} /></Box>;
  const items = [
    n(1, 'connect_request', 'Sample Player sent a Partnership request', 'They would like to train together.', state === 'all-read', '2026-12-28T09:15:00Z'),
    n(2, 'applause', 'Applause for your post', 'Two people applauded your net session.', state === 'all-read', '2026-12-27T18:40:00Z'),
    n(3, 'parent_connection', 'Parent link accepted', null, true, '2026-12-24T12:05:00Z'),
  ];
  return <Box label={`inbox, ${state}`}><InboxView threads={[{ id: 't1', person: { name: 'Sample Partner' } }, { id: 't2', person: { name: 'Example Teammate' } }]} items={items} unread={state === 'all-read' ? 0 : 2} /></Box>;
}

export function AccountPreview() {
  return (
    <Box label="account details form">
      <div style={{ maxWidth: 560, margin: '0 auto' }}>
        <PreviewAccountForm />
      </div>
    </Box>
  );
}

export function OnboardingPreview() {
  return (
    <Box label="onboarding setup, synthetic account">
      <OnboardingFlow
        initial={{ completed: false, answers: { role: 'player' }, fullName: 'Sample Player', hasDateOfBirth: true, junior: false, clubJunior: false, roles: ['player'], hand: null }}
        edit={false}
      />
    </Box>
  );
}
