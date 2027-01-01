import type { Metadata } from 'next';
import PillarPage from '@/components/marketing/PillarPage';

export const metadata: Metadata = {
  title: 'Wellness',
  description: 'Check-ins, mental skills, a routine, recovery and workload guidance, fitness and support for cricketers. Adults keep check-ins private. A junior\'s verified parent or guardian can download a summary.',
};

export default function WellnessPage() {
  return (
    <PillarPage
      eyebrow="Wellness"
      colour="#F472B6"
      title="Arrive ready to play."
      lead="Look after your body and your head. Check in, follow your trend, learn mental skills, build a routine and keep your bowling workload in check."
      cta={{ href: '/auth/sign-up', label: 'Join as a player' }}
      groups={[
        {
          status: 'live',
          items: [
            { h: 'Pre-match readiness and trend', body: 'A quick check on sleep, mood, soreness and stress, and a four-week trend of how you have been. Adults keep it private. A junior\'s verified parent or guardian can download a summary. Notes are never printed.' },
            { h: 'Checklists and your routine', body: 'The night before, the morning, at the ground and between balls, with ticks saved for the day and a routine you build yourself.' },
            { h: 'Mental skills', body: 'Written guides on breathing, focus, self-talk, imagery and pressure, including a six-week programme.' },
            { h: 'Recovery and workload', body: 'Sleep, hydration, cool-down and bowling workload guidance by age, with red flags to watch for.' },
            
            { h: 'Where to get support', body: 'Samaritans, Mind and NHS 111, with advice for under-18s.' },
          ],
        },
        {
          status: 'app',
          items: [
            { h: 'Breathing circle and timer', body: 'Guided breathing with an animated circle and timer in the SHIFTUP app. The website has the same exercises as written steps.' },
          ],
        },
      ]}
      note="This is general preparation and is not a medical or clinical service."
    />
  );
}
