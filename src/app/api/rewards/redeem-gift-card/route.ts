// POST /api/rewards/redeem-gift-card  { rewardId, idempotencyKey? }
// Signed in (cookie or the app's Bearer token). A locked under-18 account cannot spend. The spend is atomic and the
// idempotency key makes a double tap spend once.
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { parseBody, unauthorized } from '@/lib/utils/http';
import { redeemGiftCard } from '@/lib/rewards/redeem';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const locked = await refuseIfLocked(user.id);
  if (locked) return locked;

  const parsed = await parseBody(req, z.object({ rewardId: z.guid(), idempotencyKey: z.string().min(8).max(100).optional() }), 'rewardId is required');
  if ('response' in parsed) return parsed.response;

  const out = await redeemGiftCard(user.id, parsed.data.rewardId, parsed.data.idempotencyKey);
  if (!out.ok) return NextResponse.json({ error: out.error, code: out.code }, { status: out.status });
  return NextResponse.json({ ok: true, redemptionId: out.redemptionId, scoresSpent: out.spent, balance: out.balance, ...(out.url ? { url: out.url } : {}), ...(out.repeat ? { repeat: true } : {}) });
}
