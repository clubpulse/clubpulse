import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { communityOpen, getConnections } from '@/lib/community/service';
import { getNotifications } from '@/lib/community/notify';
import { ClosedNotice } from '@/components/community/ui';
import { InboxView } from '@/components/community/InboxView';

export const metadata: Metadata = { title: 'Notifications and Messages' };

export default async function NotificationsPage() {
  const user = await requireUser();
  if (!communityOpen()) return <ClosedNotice />;
  const [{ items, unread }, connections] = await Promise.all([
    getNotifications(createAdminClient(), user.id),
    getConnections(user.id),
  ]);
  const threads = connections.success ? connections.data.filter((c) => c.state === 'connected') : [];
  return <InboxView threads={threads} items={items} unread={unread} />;
}
