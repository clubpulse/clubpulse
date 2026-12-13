import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { listJuniorsForParent } from '@/lib/mobile/club-data';
import { SHIFTUP_SAFEGUARDING } from '@/lib/account/lock';
import ParentApprovals from '../community/page';
import { cardStyle } from '@/components/community/ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Safety' };

// One Safety tab: Consent, Coach Outreach Approvals and Report a Concern, which is always free to use.
export default async function ParentSafety() {
  const user = await requireUser();
  const juniors = await listJuniorsForParent(user.id);
  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16, fontFamily: "'Inter', sans-serif" }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: '-0.03em', margin: '8px 0' }}>Safety</h1>
      <p style={{ marginTop: 0 }}><strong>If a child is in immediate danger, call 999.</strong></p>

      <section aria-labelledby="consent" style={{ ...cardStyle, marginBottom: 16 }}>
        <h2 id="consent" style={{ marginTop: 0, fontSize: 20 }}>Consent</h2>
        {juniors.length === 0 ? <p style={{ margin: 0 }}>No linked juniors yet.</p> : juniors.map((j) => (
          <p key={j.id} style={{ margin: '8px 0' }}><Link href={`/parent/juniors/${j.id}`} style={{ color: '#C6FF1A', fontWeight: 700 }}>{j.full_name}</Link>: {j.consent_given ? 'consent given' : 'consent needed'}</p>
        ))}
      </section>

      <section aria-labelledby="approvals" style={{ marginBottom: 16 }}>
        <h2 id="approvals" style={{ fontSize: 20 }}>Coach outreach approvals</h2>
        <ParentApprovals />
      </section>

      <section aria-labelledby="concern" style={cardStyle}>
        <h2 id="concern" style={{ marginTop: 0, fontSize: 20 }}>Report a concern</h2>
        <p>Always free. {SHIFTUP_SAFEGUARDING.organisation} is the safeguarding organisation for SHIFTUP. The safeguarding lead is {SHIFTUP_SAFEGUARDING.lead} and the deputy is {SHIFTUP_SAFEGUARDING.deputy}. You can also tell your club safeguarding officer, or call the NSPCC helpline on 0808 800 5000.</p>
        <p style={{ marginBottom: 0 }}><Link href="/parent/concern" style={{ color: '#C6FF1A', fontWeight: 700 }}>Report a concern</Link></p>
      </section>
    </div>
  );
}
