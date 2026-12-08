import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { communityOpen } from '@/lib/community/service';
import { getCardForEditing } from '@/lib/community/player-card';
import { CareerInnings } from '@/components/community/CareerInnings';
import { saveMyProfileAction } from '@/lib/actions/community-social';
import { ClosedNotice, ProfileForm, cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My Player Card' };

export default async function MyCommunityProfile() {
  const user = await requireUser();
  if (!communityOpen()) return <ClosedNotice />;
  const r = await getCardForEditing(user.id);
  const p = r.success ? r.data : null;
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: 16 }}>
      <h1>My Player Card</h1>
      <p>One profile for the Community and your Cricket CV. Other people see your first name and club, a rough distance, and what you write here. Never your address or your exact location.</p>
      <div style={cardStyle}>
        <ProfileForm initial={{ headline: p?.headline ?? '', about: p?.about ?? '', openToClub: p?.openToClub ?? false, lookingFor: p?.lookingFor ?? [], standard: p?.standard ?? '', availability: p?.availability ?? [], primaryRole: p?.primaryRole ?? '', battingStyle: p?.battingStyle ?? '', bowlingStyle: p?.bowlingStyle ?? '', clubsPlayedFor: p?.clubsPlayedFor ?? '' }}
          onSave={saveMyProfileAction} />
      </div>
      <div style={{ ...cardStyle, marginTop: 16 }}>
        <CareerInnings clubsPlayedFor={p?.clubsPlayedFor ?? ''} seasons={p?.careerInnings ?? []} />
        <p style={{ opacity: 0.75 }}>Career Innings comes from your Cricket CV season stats. Add seasons on the Cricket CV page.</p>
      </div>
    </div>
  );
}
