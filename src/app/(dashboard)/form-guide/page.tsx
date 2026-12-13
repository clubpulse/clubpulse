import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getAudience } from '@/lib/nav/audience';
import { Note, PageTitle } from '@/components/app/blocks';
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 980 }}>
      <div>
        <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>Active roster</div>
        <PageTitle>My Students</PageTitle>
      </div>
      <Note>Your players&apos; technique progress, from sessions you have confirmed. Wellness is never shown for under-18s.</Note>
      {coach ? (
        <PlayersProgress embedded />
      ) : (
        <Note>Form Guide is for coaches. Players follow their own marks in My Progress.</Note>
      )}
    </div>
  );
}
