import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { listJuniorsForParent } from '@/lib/mobile/club-data';
import { ListRow, Note, PageTitle, PillLink } from '@/components/app/blocks';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My Juniors' };

export default async function MyJuniorsPage() {
  const user = await requireUser();
  const juniors = await listJuniorsForParent(user.id);
  return (
    <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <PageTitle>My Juniors</PageTitle>
      <Note>Your children: consents, details and safeguarding. A club admin confirms each new link.</Note>
      {juniors.length === 0 && <Note>No linked juniors yet. Children you register with your club will appear here.</Note>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {juniors.map((j) => (
          <ListRow key={j.id} href={`/parent/juniors/${j.id}`} icon="user" color="#F472B6" title={j.full_name} sub={`${j.link_verified ? 'Linked' : 'Waiting for the club'} · ${j.consent_given ? 'Consent given' : 'Consent needed'}`} />
        ))}
      </div>
      <PillLink href="/parent/juniors/new" color="#F472B6">Add a junior</PillLink>
      <Note>If a child is in immediate danger, call 999.</Note>
    </div>
  );
}
