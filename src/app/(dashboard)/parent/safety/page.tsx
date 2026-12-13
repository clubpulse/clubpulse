import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { listJuniorsForParent } from '@/lib/mobile/club-data';
import { SHIFTUP_SAFEGUARDING } from '@/lib/account/lock';
import ParentApprovals from '../community/page';
import { ListRow, Note, PageTitle, PillLink } from '@/components/app/blocks';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Safety' };

// One Safety tab: Consent, Coach Outreach Approvals and Report a Concern, which is always free to use.
export default async function ParentSafety() {
  const user = await requireUser();
  const juniors = await listJuniorsForParent(user.id);
  return (
    <div style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <PageTitle>Safety</PageTitle>
      <Note><strong style={{ color: '#fff' }}>If a child is in immediate danger, call 999.</strong></Note>

      <section aria-labelledby="consent" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 id="consent" className="app-section" style={{ margin: 0 }}>Consent</h2>
        {juniors.length === 0 ? <Note>No linked juniors yet.</Note> : juniors.map((j) => (
          <ListRow key={j.id} href={`/parent/juniors/${j.id}`} icon="shield" color="#2DD4BF" title={j.full_name} tag={j.consent_given ? 'Given' : 'Needed'} />
        ))}
      </section>

      <section aria-labelledby="approvals" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <h2 id="approvals" className="app-section" style={{ margin: 0 }}>Coach outreach approvals</h2>
        <ParentApprovals />
      </section>

      <section aria-labelledby="concern" className="app-card" style={{ border: '1px solid rgba(240,226,190,0.35)', borderRadius: 16, padding: 16, gap: 8 }}>
        <h2 id="concern" className="app-eyebrow" style={{ margin: 0, color: '#F0E2BE' }}>Report a concern</h2>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'rgba(255,255,255,0.8)' }}>Always free. {SHIFTUP_SAFEGUARDING.organisation} is the safeguarding organisation for SHIFTUP. The safeguarding lead is {SHIFTUP_SAFEGUARDING.lead} and the deputy is {SHIFTUP_SAFEGUARDING.deputy}. You can also tell your club safeguarding officer, or call the NSPCC helpline on 0808 800 5000.</p>
        <PillLink href="/parent/concern" color="#F0E2BE">Report a concern</PillLink>
      </section>
    </div>
  );
}
