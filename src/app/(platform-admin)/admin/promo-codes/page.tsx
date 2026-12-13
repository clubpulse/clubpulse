import { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { formatDate } from '@/lib/platform-admin';
import { Cell, EmptyState, PageHeader, Table } from '@/components/platform-admin/ui';
import { ActionButton, AdminForm, Field } from '@/components/platform-admin/ActionButton';
import { pounds } from '@/lib/payments/pricing';

export const metadata: Metadata = { title: 'Promo Codes & Discounts' };

export default async function PromoAdmin() {
  await requireAdmin();
  const { data } = await createAdminClient().from('promo_codes').select('*').order('created_at', { ascending: false });
  return (
    <>
      <PageHeader title="Square Promo Codes & Discounts" description="Codes are checked on the server at checkout. Order of savings: base price, minus 20% verified club, minus promo code, minus Scores (500 = £1), never below £0.00. A code that does not stack replaces the club saving." />
      <AdminForm url="/api/admin/promo-codes" action="create" submit="Create code" numbers={['percent', 'maxRedemptions']} pounds={['fixedPence']}>
        <Field label="Code" name="code" placeholder="SPRING10" />
        <label className="grid gap-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">Type
          <select name="kind" className="min-h-[44px] rounded-lg border border-neutral-700 bg-black px-3 text-sm font-normal normal-case tracking-normal text-white"><option value="percent">Percent off</option><option value="fixed">Fixed GBP off</option></select>
        </label>
        <Field label="Percent (if percent)" name="percent" type="number" required={false} placeholder="10" />
        <Field label="Amount GBP (if fixed)" name="fixedPence" type="number" step="0.01" required={false} placeholder="5.00" />
        <Field label="Max redemptions" name="maxRedemptions" type="number" required={false} />
        <Field label="Ends" name="endsAt" type="date" required={false} />
        <label className="flex min-h-[44px] items-center gap-2 text-sm text-neutral-300"><input type="checkbox" name="stacks" value="true" defaultChecked className="h-5 w-5" /> Stacks with the club saving</label>
      </AdminForm>
      <h2 className="mb-3 mt-8 text-lg font-semibold">Codes</h2>
      {!data?.length ? <EmptyState icon="" title="No codes yet" /> : (
        <Table headers={['Code', 'Value', 'Redeemed', 'Ends', 'Stacking', 'Active']}>
          {data.map((c) => (
            <tr key={c.id as string}>
              <Cell><b className="text-white">{c.code}</b></Cell>
              <Cell>{c.kind === 'percent' ? `${c.percent}% off` : `${pounds(c.fixed_pence as number)} off`}</Cell>
              <Cell>{c.redeemed_count}{c.max_redemptions ? ` of ${c.max_redemptions}` : ''}</Cell>
              <Cell>{formatDate(c.ends_at as string | null)}</Cell>
              <Cell><ActionButton url="/api/admin/promo-codes" body={{ action: 'stacks', id: c.id, value: !c.stacks }} label={c.stacks ? 'Stacks: on' : 'Stacks: off'} tone="ghost" /></Cell>
              <Cell><ActionButton url="/api/admin/promo-codes" body={{ action: 'toggle', id: c.id, value: !c.active }} label={c.active ? 'Active' : 'Paused'} tone={c.active ? 'primary' : 'ghost'} /></Cell>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
