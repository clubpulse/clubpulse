// GET /api/coach/payouts -> { totals: { pending, available, paid }, rows }  (pence)
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { unauthorized } from '@/lib/utils/http';
import { ledgerTotals, type LedgerState } from '@/lib/payments/pricing';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { data } = await createAdminClient().from('coach_payout_ledger').select('id, source_kind, amount_pence, fee_pence, state, created_at, available_at, paid_at').eq('coach_user_id', user.id).order('created_at', { ascending: false }).limit(100);
  const rows = (data ?? []) as { state: LedgerState; amount_pence: number }[];
  return NextResponse.json({ totals: ledgerTotals(rows), rows: data ?? [] });
}
