import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { communityOpen } from '@/lib/community/service';
import { followState } from '@/lib/community/social';
import { getPlayerCard } from '@/lib/community/player-card';
import { CareerInnings } from '@/components/community/CareerInnings';
import { BATTING_STYLE_LABELS, BOWLING_STYLE_LABELS, PRIMARY_ROLE_LABELS } from '@/lib/types/cricket-cv';
import { followAction, connectAction, blockAction } from '@/lib/actions/community-social';
import { ActionButton, ClosedNotice, cardStyle } from '@/components/community/ui';
import { ReportProfileButton } from '@/components/community/ReportProfileButton';
import { AskParentForm } from '@/components/community/AskParentForm';
import { canAskJunior } from '@/lib/community/guardian';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Player Card' };

export default async function PersonPage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  const user = await requireUser();
  if (!communityOpen()) return <ClosedNotice />;
  const r = await getPlayerCard(user.id, userId);
  if (!r.success) return <div style={{ padding: 16 }}><h1>Profile not found</h1></div>;
  const p = r.data;
  const f = p.mine ? null : await followState(user.id, 'player', userId);
  // An adult who coaches this young person may ask their parent; nobody else sees this
  const mayAsk = !p.mine && p.junior && p.link === 'none' && (await canAskJunior(user.id, userId));
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: 16 }}>
      <div style={cardStyle}>
        <h1 style={{ marginTop: 0 }}>{p.name}</h1>
        <p>{[p.club, p.roles.join(', ')].filter(Boolean).join(' · ')}</p>
        {p.openToClub && <p><span style={{ background: 'rgba(34,197,94,0.2)', border: '1px solid #22C55E', borderRadius: 999, padding: '3px 12px', fontWeight: 700 }}>Open to a new club</span></p>}
        {p.headline && <p><strong>{p.headline}</strong></p>}
        {p.about && <p>{p.about}</p>}
        {(p.primaryRole || p.battingStyle || p.bowlingStyle) && <p>{[p.primaryRole && PRIMARY_ROLE_LABELS[p.primaryRole], p.battingStyle && BATTING_STYLE_LABELS[p.battingStyle], p.bowlingStyle && BOWLING_STYLE_LABELS[p.bowlingStyle]].filter(Boolean).join(' · ')}</p>}
        {p.standard && <p>Standard: {p.standard}</p>}
        {p.availability.length > 0 && <p>Free: {p.availability.map((a) => a === 'weekends' ? 'weekends' : 'weekday evenings').join(', ')}</p>}
        {p.lookingFor.length > 0 && <p>Looking for: {p.lookingFor.join(', ')}</p>}
        <p>{p.connections} Partnership{p.connections === 1 ? '' : 's'}</p>
        <CareerInnings clubsPlayedFor={p.clubsPlayedFor} seasons={p.careerInnings} />
        {!p.mine && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {p.link === 'none' && !mayAsk && <ActionButton label="Ask to partner" run={connectAction.bind(null, userId, true)} />}
            {p.link === 'incoming' && <ActionButton label="Accept" run={connectAction.bind(null, userId, true)} />}
            {p.link === 'requested' && <span>Request sent</span>}
            {p.link === 'connected' && <span>In your Partnerships</span>}
            {p.link === 'awaiting_parents' && <span>Waiting for parents to say yes</span>}
            {f?.canFollow && <ActionButton quiet label={f.following ? 'Unfollow' : 'Follow'} run={followAction.bind(null, 'player', userId, !f.following)} />}
            <ReportProfileButton userId={userId} />
            <ActionButton quiet label="Block" confirm="Block this person? They will not be able to find you." run={blockAction.bind(null, userId)} />
          </div>
        )}
      </div>
      {mayAsk && <div style={{ ...cardStyle, marginTop: 16 }}><AskParentForm juniorId={userId} name={p.name} /></div>}
    </div>
  );
}
