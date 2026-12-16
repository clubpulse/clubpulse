import { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { parseAdminStats } from '@/lib/platform-admin';
import { ErrorNote, PageHeader, StatCard } from '@/components/platform-admin/ui';
import { ActionButton } from '@/components/platform-admin/ActionButton';
import { ledgerTotals, paidRevenuePence, pounds } from '@/lib/payments/pricing';
import { daysAgoIso } from '@/lib/utils/dates';

export const metadata: Metadata = { title: 'Admin' };

export default async function AdminDashboardPage() {
  await requireAdmin();
  const { data, error } = await createAdminClient().rpc('admin_stats');
  const stats = parseAdminStats(data);

  // v6 marketplace KPIs. Each query is best-effort: before the v6 migration is applied they simply read as zero.
  const db = createAdminClient();
  const since = daysAgoIso(30);
  const [paid, ledger, groups, enquiries, dbs, refunds] = await Promise.all([
    db.from('square_payments').select('total_pence, breakdown').eq('status', 'paid').gte('paid_at', since),
    db.from('coach_payout_ledger').select('state, amount_pence'),
    db.from('small_group_sessions').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    db.from('club_enquiries').select('id', { count: 'exact', head: true }),
    db.from('dbs_checks').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    db.from('square_payments').select('id', { count: 'exact', head: true }).or('status.eq.refund_failed,breakdown->>refund_pending.eq.true'),
  ]);
  const revenue30 = paidRevenuePence((paid.data ?? []).map((r) => ({ total_pence: r.total_pence as number, breakdown: r.breakdown })));
  const led = ledgerTotals((ledger.data ?? []).map((r) => ({ state: r.state as 'pending' | 'available' | 'paid', amount_pence: r.amount_pence as number })));

  return (
    <>
      <PageHeader title="Dashboard" description="Platform-wide totals across all users." />
      {error && <ErrorNote message={`Couldn't load stats (${error.message}). Has the admin_role migration been run?`} />}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total users" value={stats.totalUsers} accent="crimson" />
        <StatCard label="Analyse sessions" value={stats.analyseSessions} />
        <StatCard
          label="Points issued"
          value={stats.pointsIssued}
          hint={stats.pointsInCirculation === null ? undefined : `${stats.pointsInCirculation.toLocaleString('en-GB')} in circulation`}
        />
        <StatCard label="Marketplace clicks" value={stats.marketplaceClicks} accent="crimson" />
        <StatCard label="Highlight reels" value={stats.highlightReels} hint={`${stats.totalClips.toLocaleString('en-GB')} clips in total`} />
        <StatCard label="Square revenue, 30 days" value={pounds(revenue30)} />
        <StatCard label="Coach payouts to pay" value={pounds(led.available)} accent="crimson" hint={`${pounds(led.pending)} pending`} />
        <StatCard label="Open small-group adverts" value={groups.count ?? 0} />
        <StatCard label="Club interest enquiries" value={enquiries.count ?? 0} />
        <StatCard label="DBS checks awaiting review" value={dbs.count ?? 0} accent="crimson" />
        <StatCard label="Refunds to retry" value={refunds.count ?? 0} accent="crimson" hint="Charged, nothing granted, refund did not finish" />
      </div>
      {(refunds.count ?? 0) > 0 && (
        <div className="mt-4">
          <ActionButton url="/api/admin/refunds" body={{}} label="Retry refunds" confirm="Try the unfinished refunds again?" />
        </div>
      )}
    </>
  );
}
