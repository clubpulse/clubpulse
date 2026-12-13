import { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { displayName, formatDate, profilesById } from '@/lib/platform-admin';
import { Cell, EmptyState, PageHeader, StatCard, Table } from '@/components/platform-admin/ui';
import { ActionButton } from '@/components/platform-admin/ActionButton';
import { ledgerTotals, pounds } from '@/lib/payments/pricing';

export const metadata: Metadata = { title: 'Coach Payouts Ledger' };

export default async function PayoutsAdmin() {
  await requireAdmin();
  const db = createAdminClient();
  const { data: rows } = await db.from('coach_payout_ledger').select('*').order('created_at', { ascending: false }).limit(500);
  const { data: accounts } = await db.from('coach_payout_accounts').select('coach_user_id, account_holder, sort_code_masked, account_last4');
  const profiles = await profilesById(db, (rows ?? []).map((r) => r.coach_user_id as string));
  const all = (rows ?? []).map((r) => ({ state: r.state as 'pending' | 'available' | 'paid', amount_pence: r.amount_pence as number }));
  const t = ledgerTotals(all);
  const byCoach = new Map<string, typeof rows>();
  for (const r of rows ?? []) { const k = r.coach_user_id as string; byCoach.set(k, [...(byCoach.get(k) ?? []), r]); }

  return (
    <>
      <PageHeader title="Coach Payouts Ledger" description="Square payments land as Pending, move to Available when the session or review completes, and are marked Paid after you send the UK bank transfer." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending" value={pounds(t.pending)} />
        <StatCard label="Available to pay" value={pounds(t.available)} accent="crimson" />
        <StatCard label="Paid" value={pounds(t.paid)} />
      </div>
      {!byCoach.size ? <EmptyState icon="" title="No payouts yet">Coach earnings appear here after the first paid booking.</EmptyState> : (
        <Table headers={['Coach', 'Bank details', 'Pending', 'Available', 'Paid', 'Last activity', '']}>
          {[...byCoach.entries()].map(([coachId, list]) => {
            const lt = ledgerTotals((list ?? []).map((r) => ({ state: r.state as 'pending' | 'available' | 'paid', amount_pence: r.amount_pence as number })));
            const acct = (accounts ?? []).find((a) => a.coach_user_id === coachId);
            return (
              <tr key={coachId}>
                <Cell>{displayName(profiles.get(coachId))}</Cell>
                <Cell>{acct ? <span>{acct.account_holder}<br /><span className="text-xs text-neutral-500">{acct.sort_code_masked} · ending {acct.account_last4}</span></span> : <span className="text-amber-300">Not added</span>}</Cell>
                <Cell>{pounds(lt.pending)}</Cell>
                <Cell>{pounds(lt.available)}</Cell>
                <Cell>{pounds(lt.paid)}</Cell>
                <Cell>{formatDate((list ?? [])[0]?.created_at as string)}</Cell>
                <Cell>{lt.available > 0 ? <ActionButton url="/api/admin/payouts" body={{ coachId }} label="Mark Paid" confirm={`Mark ${pounds(lt.available)} as paid? Do this after the bank transfer has been sent.`} /> : null}</Cell>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}
