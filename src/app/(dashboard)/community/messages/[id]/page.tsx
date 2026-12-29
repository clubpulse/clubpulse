import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { communityOpen, getMessages } from '@/lib/community/service';
import { Chat } from '@/components/community/Chat';
import { ClosedNotice, cardStyle } from '@/components/community/ui';

export const metadata: Metadata = { title: 'Messages' };

export default async function MessagesPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!communityOpen()) return <ClosedNotice />;
  const { id } = await params;
  const r = await getMessages(user.id, id);
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '8px 0 24px' }}>
      <p style={{ margin: '0 0 12px' }}><Link href="/community/partnerships" style={{ color: '#10251E', fontWeight: 700 }}>Partnerships</Link></p>
      {r.success ? (
        <>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#10251E' }}>Messages</p>
          <h1 style={{ margin: '6px 0 4px', fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 'clamp(32px, 5vw, 48px)', letterSpacing: '-0.03em', textTransform: 'uppercase', color: '#101211' }}>{r.data.person.name}</h1>
          {r.data.person.club && <p style={{ color: '#3d4440', margin: '0 0 16px' }}>{r.data.person.club}</p>}
          <Chat connectionId={id} personId={r.data.person.id} personName={r.data.person.name} messages={r.data.messages} />
        </>
      ) : (
        <div style={cardStyle}><h2 style={{ marginTop: 0 }}>Conversation not found</h2><p>This conversation is not available to you.</p></div>
      )}
    </div>
  );
}
