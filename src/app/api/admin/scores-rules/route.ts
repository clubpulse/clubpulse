// POST /api/admin/scores-rules { source, defaultAmount, label?, description?, countsToCap? }   SHIFTUP Admin only.
// Edits one row of scores_rules. Rows are never added or removed here, and scores_ledger is untouched.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { getAdminContext } from '@/lib/auth/admin';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!(await getAdminContext(user.id)).isPlatformAdmin) return fail('Forbidden', 403);
  const b = (await readJson(req)) as Record<string, unknown> | null;
  const source = typeof b?.source === 'string' ? b.source : '';
  const amount = Math.round(Number(b?.defaultAmount));
  if (!source || !Number.isFinite(amount) || amount < 0 || amount > 100000) return fail('Enter a points value between 0 and 100000.', 400);
  const patch: Record<string, unknown> = { default_amount: amount };
  if (typeof b?.label === 'string' && b.label.trim()) patch.label = b.label.trim().slice(0, 80);
  if (typeof b?.description === 'string') patch.description = b.description.trim().slice(0, 300);
  if (typeof b?.countsToCap === 'boolean') patch.counts_to_cap = b.countsToCap;
  const { error, count } = await createAdminClient().from('scores_rules').update(patch, { count: 'exact' }).eq('source', source);
  if (error) return fail('Could not save that rule.', 500);
  return count ? NextResponse.json({ ok: true }) : fail('Rule not found.', 404);
}
