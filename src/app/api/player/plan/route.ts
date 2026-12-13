// GET  /api/player/plan            → what this player can buy and what they have
// POST /api/player/plan  { plan }  { plan, promoCode?, scores? } → { url } of the Square page to pay on

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createPlayerCheckout, getPlayerPlan } from '@/lib/billing/player';
import { fail, readJson, unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  return NextResponse.json(await getPlayerPlan(user.id));
}

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();

  const body = (await readJson(req)) as { plan?: unknown; promoCode?: unknown; scores?: unknown } | null;
  const plan = body?.plan;
  const promoCode = typeof body?.promoCode === 'string' && body.promoCode.trim() ? body.promoCode.trim() : null;
  const scores = typeof body?.scores === 'number' && body.scores > 0 ? Math.floor(body.scores) : 0;
  try {
    const res = await createPlayerCheckout(user.id, user.email ?? null, plan, { promoCode, scores });
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json({ url: res.url });
  } catch (err) {
    console.error('[player/plan] checkout failed:', err);
    return fail('Could not start the payment. Nothing has been charged.', 502);
  }
}
