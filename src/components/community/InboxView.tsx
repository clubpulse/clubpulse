import Link from 'next/link';
import { ActionButton } from '@/components/community/ui';
import { markNotificationsReadAction } from '@/lib/actions/community-social';
import type { NotificationRow } from '@/lib/community/notify';
import '@/components/phase09a/p9a.css';

type Thread = { id: string; person: { name: string } };

const noticeHref = (kind: NotificationRow['kind']) =>
  kind === 'applause' ? '/community/feed' : kind === 'parent_connection' ? '/parent/community' : '/community/partnerships';

const KIND_LABEL = (kind: NotificationRow['kind']) =>
  kind === 'applause' ? 'Applause' : kind === 'parent_connection' ? 'Parent link' : 'Partnership';

const STAMP = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
const stamp = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : STAMP.format(d); };

export function InboxView({ threads, items, unread }: { threads: Thread[]; items: NotificationRow[]; unread: number }) {
  return (
    <div className="p9a p9a-inbox">
      <div className="p9a-head">
        <div>
          <h1>Inbox</h1>
          <p>Notifications and Messages</p>
        </div>
      </div>
      <div className="p9a-cols">
        <section className="p9a-sec" aria-labelledby="inbox-messages">
          <h2 id="inbox-messages">Messages</h2>
          {threads.length === 0 ? (
            <div className="p9a-empty-block">
              <p style={{ margin: 0 }}>Messages open once you have a Partnership.</p>
              <Link href="/community/partnerships" className="p9a-link">Open Partnerships</Link>
            </div>
          ) : (
            <ul className="p9a-rows">
              {threads.map((t) => (
                <li key={t.id}>
                  <Link href={`/community/messages/${t.id}`} className="p9a-row" data-unread="false" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
                    <span className="p9a-row-title" style={{ fontWeight: 700 }}>{t.person.name}</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="p9a-sec" aria-labelledby="inbox-notifications">
          <h2 id="inbox-notifications">Notifications {unread > 0 && <span className="p9a-count" aria-label={`${unread} unread`}>{unread}</span>}</h2>
          {unread > 0 && <div className="p9a-markall"><ActionButton quiet label="Mark all as read" run={markNotificationsReadAction} /></div>}
          {items.length === 0 && <p className="p9a-empty-block" style={{ margin: 0 }}>Nothing yet. Partnership requests, people who accept yours, and Applause for your posts appear here.</p>}
          <ul className="p9a-rows">
            {items.map((n) => (
              <li key={n.id}>
                <Link href={noticeHref(n.kind)} className="p9a-row" data-unread={n.read ? 'false' : 'true'}>
                  <span className="p9a-dot" aria-hidden="true" />
                  <span>
                    <span className="p9a-row-kind">{KIND_LABEL(n.kind)}{n.read ? '' : ', unread'}</span>
                    <span className="p9a-row-title">{n.title}</span>
                    {n.body && <span className="p9a-row-body">{n.body}</span>}
                  </span>
                  <time className="p9a-row-time" dateTime={n.createdAt}>{stamp(n.createdAt)}</time>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
