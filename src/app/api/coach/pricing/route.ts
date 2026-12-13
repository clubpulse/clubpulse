// GET /api/coach/pricing -> { analysis, one_to_one }   PUT { sheet, price, fee_mode } -> saved sheet
// Two separate sheets per coach. Price is coach-set, GBP, at least 10 pounds. The 5% fee mode is per sheet.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';
import { DEFAULT_FEE_MODE, feeBreakdown, isFeeMode, parseCoachPrice } from '@/lib/payments/pricing';

async function isCoach(userId: string): Promise<boolean> {
  const { data } = await createAdminClient().from('coach_profiles').select('id').eq('user_id', userId).limit(1);
  return (data?.length ?? 0) > 0;
}

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const { data } = await createAdminClient().from('coach_pricing_sheets').select('sheet_kind, price_pence, fee_mode').eq('coach_user_id', user.id);
  const by = (k: string) => data?.find((r) => r.sheet_kind === k) ?? null;
  return NextResponse.json({ analysis: by('analysis'), one_to_one: by('one_to_one'), default_fee_mode: DEFAULT_FEE_MODE });
}

export async function PUT(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!(await isCoach(user.id))) return fail('Only coaches can set prices.', 403);
  const b = (await readJson(req)) as { sheet?: unknown; price?: unknown; fee_mode?: unknown } | null;
  if (b?.sheet !== 'analysis' && b?.sheet !== 'one_to_one') return fail('Choose a pricing sheet.', 400);
  const price = parseCoachPrice(b.price);
  if (!price.ok) return fail(price.error, 400);
  const mode = b.fee_mode === undefined ? DEFAULT_FEE_MODE : b.fee_mode;
  if (!isFeeMode(mode)) return fail('Choose who pays the fee.', 400);
  const { error } = await createAdminClient().from('coach_pricing_sheets').upsert({ coach_user_id: user.id, sheet_kind: b.sheet, price_pence: price.pence, fee_mode: mode, updated_at: new Date().toISOString() }, { onConflict: 'coach_user_id,sheet_kind' });
  if (error) return fail('Could not save the price.', 500);
  return NextResponse.json({ sheet: b.sheet, price_pence: price.pence, fee_mode: mode, preview: feeBreakdown(price.pence, mode) });
}
