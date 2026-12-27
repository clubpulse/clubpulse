// POST /api/rewards/unlock-offer  { promotionId, idempotencyKey? }
// Signed in (cookie or the app's Bearer token). A locked under-18 account cannot spend. The promotion is checked
// against the live Awin list on the server. A repeat unlock returns the saved code without charging Scores again.
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { refuseIfLocked } from '@/lib/account/lock';
import { parseBody, unauthorized } from '@/lib/utils/http';
import { unlockOffer } from '@/lib/rewards/redeem';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const locked = await refuseIfLocked(user.id);
  if (locked) return locked;

  const parsed = await parseBody(
    req,
    z.object({ promotionId: z.number().int().positive(), idempotencyKey: z.string().min(8).max(100).optional() }),
    'promotionId is required',
  );
  if ('response' in parsed) return parsed.response;

  const out = await unlockOffer(user.id, parsed.data.promotionId, parsed.data.idempotencyKey);
  if (!out.ok) return NextResponse.json({ error: out.error, code: out.code }, { status: out.status });
  return NextResponse.json({
    ok: true,
    redemptionId: out.redemptionId,
    scoresSpent: out.spent,
    balance: out.balance,
    advertiserName: out.advertiserName,
    ...(out.voucherCode ? { voucherCode: out.voucherCode } : {}),
    ...(out.url ? { shopUrl: out.url, url: out.url } : {}),
    ...(out.repeat ? { repeat: true } : {}),
  });
}
