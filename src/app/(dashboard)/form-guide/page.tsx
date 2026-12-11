import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getAudience } from '@/lib/nav/audience';
import { PlayersProgress } from '@/components/coaching/PlayersProgress';

export const metadata: Metadata = {
  title: 'Form Guide',
  description: "Your players' technique progress.",
};

export default async function FormGuidePage() {
  const user = await requireUser();
  const audience = await getAudience(user.id);
  const coach = audience.roles.includes('coach');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: '26px', color: '#fff', margin: 0, letterSpacing: '-0.3px' }}>Form Guide</h1>
      <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.45)', margin: '0 0 8px' }}>Your players&apos; technique progress, from sessions you have confirmed.</p>
      {coach ? (
        <PlayersProgress embedded />
      ) : (
        <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.55)', margin: 0 }}>Form Guide is for coaches. Players follow their own marks in My Progress.</p>
      )}
    </div>
  );
}
