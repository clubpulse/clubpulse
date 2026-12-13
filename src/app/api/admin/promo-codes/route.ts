// POST /api/admin/promo-codes { action: create | toggle | stacks, ... }   SHIFTUP Admin only.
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
  const db = createAdminClient();
  if (b?.action === 'create') {
    const code = String(b.code ?? '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);
    const percent = b.kind === 'percent' ? Math.round(Number(b.percent)) : null;
    const fixed = b.kind === 'fixed' ? Math.round(Number(b.fixedPence)) : null;
    if (!code) return fail('Enter a code.', 400);
    if (b.kind === 'percent' ? !(percent! >= 1 && percent! <= 100) : !(b.kind === 'fixed' && fixed! > 0)) return fail('Check the amount.', 400);
    const { error } = await db.from('promo_codes').insert({ code, kind: b.kind, percent, fixed_pence: fixed, stacks: b.stacks !== false, max_redemptions: b.maxRedemptions ? Math.round(Number(b.maxRedemptions)) : null, ends_at: b.endsAt ? new Date(String(b.endsAt)).toISOString() : null });
    return error ? fail('Could not create that code. It may already exist.', 400) : NextResponse.json({ ok: true });
  }
  if ((b?.action === 'toggle' || b?.action === 'stacks') && typeof b.id === 'string') {
    const patch = b.action === 'toggle' ? { active: b.value === true } : { stacks: b.value === true };
    const { error } = await db.from('promo_codes').update(patch).eq('id', b.id);
    return error ? fail('Could not update the code.', 500) : NextResponse.json({ ok: true });
  }
  return fail('Unknown action.', 400);
}
