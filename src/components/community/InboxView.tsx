import Link from 'next/link';
import { Bell, MessageSquare } from 'lucide-react';
import { AppIcon } from '@/components/app/AppIcon';
import { ActionButton } from '@/components/community/ui';
import { markNotificationsReadAction } from '@/lib/actions/community-social';
import type { NotificationRow } from '@/lib/community/notify';

type Thread = { id: string; person: { name: string } };

const noticeHref = (kind: NotificationRow['kind']) =>
  kind === 'applause' ? '/community/feed' : kind === 'parent_connection' ? '/parent/community' : '/community/partnerships';

export function InboxView({ threads, items, unread }: { threads: Thread[]; items: NotificationRow[]; unread: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ margin: 0, fontFamily: "var(--font-syne), 'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 28, letterSpacing: '-0.03em', color: '#fff' }}>Inbox</h1>
        <p style={{ margin: '4px 0 0', fontSize: 14, color: 'rgba(255,255,255,0.72)' }}>Notifications and Messages</p>
      </div>
      <div className="inbox-grid">
        <section className="inbox-card" aria-labelledby="inbox-messages">
          <div className="inbox-card-head">
            <span className="inbox-icon"><MessageSquare size={20} strokeWidth={1.8} aria-hidden /></span>
            <h2 id="inbox-messages">Messages</h2>
          </div>
          {threads.length === 0 ? (
            <>
              <p className="inbox-empty">Messages open once you have a Partnership.</p>
              <Link href="/community/partnerships" className="inbox-cta">Open Partnerships</Link>
            </>
          ) : threads.map((t) => (
            <Link key={t.id} href={`/community/messages/${t.id}`} className="inbox-row">
              <span style={{ flex: 1, minWidth: 0, fontWeight: 700 }}>{t.person.name}</span>
              <span style={{ color: 'rgba(255,255,255,0.72)', display: 'inline-flex' }}><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>
            </Link>
          ))}
        </section>
        <section className="inbox-card" aria-labelledby="inbox-notifications">
          <div className="inbox-card-head">
            <span className="inbox-icon"><Bell size={20} strokeWidth={1.8} aria-hidden /></span>
            <h2 id="inbox-notifications">Notifications</h2>
          </div>
          {unread > 0 && <ActionButton quiet label="Mark all as read" run={markNotificationsReadAction} />}
          {items.length === 0 && <p className="inbox-empty">Nothing yet. Partnership requests, people who accept yours, and Applause for your posts appear here.</p>}
          {items.map((n) => (
            <Link key={n.id} href={noticeHref(n.kind)} className="inbox-row" style={{ opacity: n.read ? 0.72 : 1, alignItems: 'flex-start', flexDirection: 'column', gap: 4 }}>
              <strong>{n.title}</strong>
              {n.body && <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>{n.body}</span>}
              <span style={{ fontSize: 13, fontWeight: 700, color: '#C6FF1A' }}>Open</span>
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
