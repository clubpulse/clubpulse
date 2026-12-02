import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { SHIFTUP_SAFEGUARDING } from '@/lib/account/lock';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Report a concern' };

// Launch placeholder: tells a parent who to contact. A tracked in-app report form is unfinished (see the PR).
export default async function ConcernPage() {
  await requireUser();
  return (
    <section style={{ maxWidth: 640, color: '#fff', fontFamily: "'Inter', sans-serif", lineHeight: 1.6 }}>
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 32, margin: '0 0 12px' }}>Report a concern</h1>
      <p><strong>If a child is in immediate danger, call 999.</strong></p>
      <p>
        {SHIFTUP_SAFEGUARDING.organisation} is the safeguarding organisation for SHIFTUP. The safeguarding lead is {SHIFTUP_SAFEGUARDING.lead} and the deputy is {SHIFTUP_SAFEGUARDING.deputy}. Both hold ECB Safeguarding Level 2.
      </p>
      <p>You can also tell your club safeguarding officer, or the NSPCC helpline on 0808 800 5000.</p>
      <p><Link href="/parent" className="mg-pill">Back to Parent</Link></p>
    </section>
  );
}
