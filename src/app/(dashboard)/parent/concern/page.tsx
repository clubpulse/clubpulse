import type { Metadata } from 'next';
import { requireUser } from '@/lib/auth/server';
import { listJuniorsForParent } from '@/lib/mobile/club-data';
import { SHIFTUP_SAFEGUARDING } from '@/lib/account/lock';
import { Note, PageTitle } from '@/components/app/blocks';
import { ConcernForm } from '@/components/parent/ConcernForm';

export const metadata: Metadata = { title: 'Report a concern' };

// The same form as the phone: pick what it is about, optionally name one of your children, say what happened. It goes to the
// club safeguarding lead through /api/safeguarding/report.
export default async function ConcernPage() {
  const user = await requireUser();
  const juniors = await listJuniorsForParent(user.id).catch(() => []);
  return (
    <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <PageTitle>Report a concern</PageTitle>
      <Note><strong style={{ color: '#fff' }}>If a child is in immediate danger, call 999.</strong> This goes to your club safeguarding lead. You can also call the NSPCC helpline on 0808 800 5000.</Note>
      <ConcernForm kids={juniors.filter((j) => j.link_verified).map((j) => ({ id: j.id, name: j.full_name }))} />
      <Note>{SHIFTUP_SAFEGUARDING.organisation} looks after safeguarding. The lead is {SHIFTUP_SAFEGUARDING.lead} and the deputy is {SHIFTUP_SAFEGUARDING.deputy}.</Note>
    </div>
  );
}
