import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { getFinanceEntries, getFinanceSummary, getFinanceStats } from '@/lib/actions/finance';
import { FinanceView } from '@/components/finance/FinanceView';
import { adultServiceAccess } from '@/lib/safeguarding/adult-services-server';
import { AdultServiceNotice } from '@/components/safeguarding/AdultServiceNotice';

async function getClubId(userId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from('club_members')
    .select('club_id')
    .eq('user_id', userId)
    .limit(1)
    .single();
  return data?.club_id ?? null;
}

export default async function FinancePage() {
  const user = await requireUser();
  const gate = await adultServiceAccess(user.id);
  if (!gate.allowed) return <AdultServiceNotice decision={gate} />;
  const clubId = await getClubId(user.id);

  if (!clubId) return <FinanceView state="no-club" stats={null} summaries={[]} entries={[]} />;

  const [statsResult, summaryResult, entriesResult] = await Promise.all([
    getFinanceStats(clubId),
    getFinanceSummary(clubId),
    getFinanceEntries(clubId, { limit: 20 }),
  ]);

  return (
    <FinanceView
      stats={statsResult.success ? statsResult.data : null}
      summaries={summaryResult.success ? summaryResult.data : []}
      entries={entriesResult.success ? entriesResult.data : []}
      unavailable={!statsResult.success}
    />
  );
}
