import { Metadata } from 'next';
import { requireAdmin } from '@/lib/auth/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { PageHeader } from '@/components/platform-admin/ui';
import { ScoreRuleRow } from '@/components/platform-admin/ScoreRuleRow';

export const metadata: Metadata = { title: 'Scores Rules' };

export default async function ScoresRulesAdmin() {
  await requireAdmin();
  const { data } = await createAdminClient().from('scores_rules').select('source, label, description, category, default_amount, counts_to_cap, sort_order').order('sort_order');
  return (
    <>
      <PageHeader title="Configurable Scores Rules" description="Change how many Scores each action pays. 500 Scores = £1. Editing a rule changes future earning only; scores_ledger history is never touched." />
      <div className="grid gap-3">{(data ?? []).map((r) => <ScoreRuleRow key={r.source as string} rule={{ source: r.source as string, label: r.label as string, description: r.description as string, category: r.category as string, amount: r.default_amount as number, countsToCap: r.counts_to_cap as boolean }} />)}</div>
    </>
  );
}
