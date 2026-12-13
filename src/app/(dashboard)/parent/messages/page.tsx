import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { getParentRequests } from '@/lib/community/guardian';
import { ListRow, Note, PageTitle } from '@/components/app/blocks';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Messages' };

// Parent Messages. There is no way to start a direct message with a child here, and no adult can message a child
// directly: a coach the parent has approved can, and the parent reads that conversation and can end it at any time.
export default async function ParentMessages() {
  const user = await requireUser();
  const r = await getParentRequests(user.id);
  const active = (r.success ? r.data : []).filter((q) => q.status === 'active');
  return (
    <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <PageTitle>Messages</PageTitle>
      <Note>Messages with your club and with coaches you have approved. Nobody can message a child directly without your yes.</Note>
      <span className="app-section">Approved coach conversations</span>
      {active.length === 0 ? <Note>None yet. A conversation appears here once you approve a coach.</Note> : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {active.map((q) => <ListRow key={q.id} href={`/parent/community/contact/${q.id}`} icon="chat" color="#60A5FA" title={`${q.adultName} and ${q.childName}`} sub="Read only. You can end it at any time." />)}
        </div>
      )}
      <span className="app-section">Club and parents</span>
      <ListRow href="/community/notifications" icon="chat" color="#60A5FA" title="Open your inbox" sub="Replies from the club and other parents." />
    </div>
  );
}
