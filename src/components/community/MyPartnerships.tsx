import Link from 'next/link';
import { getConnections } from '@/lib/community/service';
import { connectAction } from '@/lib/actions/community-social';
import { ActionButton, cardStyle } from '@/components/community/ui';

/** My Partnerships: people you have accepted, requests to you and requests you sent. Same rules as before the rename. */
export async function MyPartnerships({ userId }: { userId: string }) {
  const r = await getConnections(userId);
  const rows = r.success ? r.data : [];
  const group = (state: string, title: string) => {
    const list = rows.filter((x) => x.state === state);
    if (!list.length) return null;
    return (
      <div style={{ ...cardStyle, marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>{title}</h2>
        {list.map((x) => (
          <div key={x.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
            <Link href={`/community/people/${x.person.id}`}>{x.person.name}{x.person.club ? ` \u00b7 ${x.person.club}` : ''}</Link>
            {state === 'connected' && <Link href={`/community/messages/${x.id}`} style={{ fontWeight: 600 }}>{x.last ? `${x.last.slice(0, 40)}${x.last.length > 40 ? '\u2026' : ''}` : 'Message'}</Link>}
            {state === 'incoming' && <span style={{ display: 'flex', gap: 8 }}>
              <ActionButton label="Accept" run={connectAction.bind(null, x.person.id, true)} />
              <ActionButton quiet label="Not now" run={connectAction.bind(null, x.person.id, false)} /></span>}
          </div>
        ))}
      </div>
    );
  };
  return (
    <>
      {group('incoming', 'Requests to you')}{group('connected', 'My Partnerships')}{group('requested', 'Waiting for a reply')}{group('awaiting_parents', 'Waiting for parents to say yes')}
      {rows.length === 0 && <p>No Partnerships yet. Use Find a Partner to meet cricket people.</p>}
    </>
  );
}
