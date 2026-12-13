// POST /api/player/plan/cancel → ends the plan at the end of the month already paid for (Square subscription)

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { cancelPlayerPlan } from '@/lib/billing/player';
import { fail, unauthorized } from '@/lib/utils/http';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  try {
    const res = await cancelPlayerPlan(user.id);
    if (!res.ok) return fail(res.error, res.status);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[player/plan] cancel failed:', err);
    return fail('Could not cancel your plan. Please try again.', 502);
  }
}
