import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { communityOpen, getConnections } from '@/lib/community/service';
import { getNotifications } from '@/lib/community/notify';
import { markNotificationsReadAction } from '@/lib/actions/community-social';
import { ActionButton, ClosedNotice, cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Notifications and Messages' };

export default async function NotificationsPage() {
  const user = await requireUser();
  if (!communityOpen()) return <ClosedNotice />;
  const [{ items, unread }, connections] = await Promise.all([
    getNotifications(createAdminClient(), user.id),
    getConnections(user.id),
  ]);
  const threads = connections.success ? connections.data.filter((c) => c.state === 'connected') : [];
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: 16 }}>
      <h1>Notifications and Messages</h1>
      <h2 style={{ fontSize: 16 }}>Messages</h2>
      {threads.length === 0 && <p>Messages open once you have a Partnership. <Link href="/community/partnerships">Open Partnerships</Link></p>}
      {threads.map((t) => (
        <p key={t.id} style={{ ...cardStyle, marginBottom: 8 }}><Link href={`/community/messages/${t.id}`}>{t.person.name}</Link></p>
      ))}
      <h2 style={{ fontSize: 16 }}>Notifications</h2>
      {unread > 0 && <p><ActionButton quiet label="Mark all as read" run={markNotificationsReadAction} /></p>}
      {items.length === 0 && <p>Nothing yet. Partnership requests, people who accept yours, and Applause for your posts appear here.</p>}
      {items.map((n) => (
        <div key={n.id} style={{ ...cardStyle, marginBottom: 10, opacity: n.read ? 0.7 : 1 }}>
          <strong>{n.title}</strong>
          {n.body && <p style={{ margin: '4px 0 0' }}>{n.body}</p>}
          <p style={{ margin: '6px 0 0' }}>
            <Link href={n.kind === 'applause' ? '/community/feed' : n.kind === 'parent_connection' ? '/parent/community' : '/community/partnerships'}>Open</Link>
          </p>
        </div>
      ))}
    </div>
  );
}
