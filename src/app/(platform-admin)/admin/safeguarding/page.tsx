import Link from 'next/link';
import { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { displayName, formatDate, profilesById } from '@/lib/platform-admin';
import { Cell, EmptyState, PageHeader, StatCard, Table } from '@/components/platform-admin/ui';
import { ActionButton } from '@/components/platform-admin/ActionButton';
import { msFromNow } from '@/lib/utils/dates';

export const metadata: Metadata = { title: 'Safeguarding & DBS Verification' };

export default async function SafeguardingAdmin() {
  await requireAdmin();
  const db = createAdminClient();
  const { data: checks } = await db.from('dbs_checks').select('id, user_id, club_id, check_type, certificate_number, issue_date, expiry_date, status, created_at').order('created_at', { ascending: false }).limit(200);
  const profiles = await profilesById(db, (checks ?? []).map((c) => c.user_id as string));
  const clubIds = [...new Set((checks ?? []).map((c) => c.club_id as string))];
  const { data: clubs } = clubIds.length ? await db.from('clubs').select('id, name').in('id', clubIds) : { data: [] };
  const clubName = new Map((clubs ?? []).map((c) => [c.id as string, c.name as string]));
  const soon = msFromNow(30);
  const pending = (checks ?? []).filter((c) => c.status === 'pending');
  const expiring = (checks ?? []).filter((c) => c.status === 'valid' && c.expiry_date && new Date(c.expiry_date as string).getTime() < soon);
  const { count: openReports } = await db.from('community_reports').select('id', { count: 'exact', head: true }).eq('status', 'open');

  return (
    <>
      <PageHeader title="Safeguarding & DBS Verification Queue" description="Coaches only appear in search, take bookings or reach parents once a DBS check is valid. Review pending certificates and renewals here." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Awaiting verification" value={pending.length} accent="crimson" />
        <StatCard label="Expiring in 30 days" value={expiring.length} />
        <StatCard label="Open concern reports" value={openReports ?? 0} hint="Report a Concern is always free" />
      </div>
      <p className="mb-4 text-sm"><Link href="/admin/community/reports" className="text-[#C6FF1A] underline">Open the concern reports queue</Link></p>
      {!checks?.length ? <EmptyState icon="" title="Nothing in the queue" /> : (
        <Table headers={['Coach', 'Club', 'Check', 'Certificate', 'Expires', 'Status', 'Actions']}>
          {checks.map((c) => (
            <tr key={c.id as string}>
              <Cell>{displayName(profiles.get(c.user_id as string))}</Cell>
              <Cell>{clubName.get(c.club_id as string) ?? '-'}</Cell>
              <Cell>{String(c.check_type)}</Cell>
              <Cell>{c.certificate_number ?? '-'}</Cell>
              <Cell>{formatDate(c.expiry_date as string | null)}</Cell>
              <Cell>{String(c.status)}</Cell>
              <Cell>
                <div className="flex flex-wrap gap-2">
                  {c.status !== 'valid' ? <ActionButton url="/api/admin/dbs" body={{ id: c.id, status: 'valid' }} label="Verify" confirm="Mark this DBS check as valid? The coach can then take bookings and reach parents." /> : null}
                  {c.status !== 'rejected' ? <ActionButton url="/api/admin/dbs" body={{ id: c.id, status: 'rejected' }} label="Reject" tone="danger" confirm="Reject this DBS check? The coach will lose access to juniors and bookings." /> : null}
                </div>
              </Cell>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
