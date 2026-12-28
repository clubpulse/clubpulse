// My Juniors, presentation only. The page loads the juniors on the server and passes them in; nothing here reads data,
// changes who is linked or decides who may open a record. A row opens only once the club has confirmed the link.
import Link from 'next/link';
import { AppIcon } from '@/components/app/AppIcon';
import { Note, PageTitle, PillLink } from '@/components/app/blocks';
import '@/components/phase08/p8.css';

export type JuniorRow = { id: string; full_name: string; link_verified: boolean; consent_given: boolean; relationship: string };

export function MyJuniorsView({ juniors }: { juniors: JuniorRow[] }) {
  return (
    <div className="p8-parent p8-juniors" style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <PageTitle>My Juniors</PageTitle>
      <Note>Your children: consents, details and safeguarding. A club admin confirms each new link.</Note>
      {juniors.length === 0 && <Note>No linked juniors yet. Children you register with your club will appear here.</Note>}
      <ul className="p8-junior-list" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {juniors.map((j) => {
          const body = (
            <>
              <span className="p8-junior-mark" aria-hidden><AppIcon name="user" size={18} stroke={1.8} draw={false} /></span>
              <span className="p8-junior-main">
                <span className="p8-junior-name">{j.full_name}</span>
                <span className="p8-junior-sub">{j.relationship ? `${j.relationship} · ` : ''}{j.link_verified ? 'Linked' : 'Waiting for the club'}</span>
              </span>
              <span className="p8-junior-status" data-state={j.consent_given ? 'granted' : 'needed'}>{j.consent_given ? 'Consent given' : 'Consent needed'}</span>
              {j.link_verified && <span className="p8-junior-go" aria-hidden><AppIcon name="chevron" size={16} stroke={2} draw={false} /></span>}
            </>
          );
          return (
            <li key={j.id} className="p8-junior" data-linked={j.link_verified ? 'true' : 'false'}>
              {j.link_verified ? <Link href={`/parent/juniors/${j.id}`} className="p8-junior-row">{body}</Link> : <div className="p8-junior-row">{body}</div>}
            </li>
          );
        })}
      </ul>
      <PillLink href="/parent/juniors/new" color="#C6FF1A">Add a junior</PillLink>
      <Note>If a child is in immediate danger, call 999.</Note>
    </div>
  );
}
