// GET /api/rewards/offers → live joined Awin promotions for the signed-in member. Voucher codes stay hidden until unlock.
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { unauthorized } from '@/lib/utils/http';
import { listMemberOffers } from '@/lib/rewards/offers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  return NextResponse.json(await listMemberOffers(user.id), { headers: { 'Cache-Control': 'no-store' } });
}
