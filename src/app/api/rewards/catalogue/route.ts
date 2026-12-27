// GET /api/rewards/catalogue → the V1 Rewards catalogue for the signed-in person (web and phone use the same one)
import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { getRewardsCatalogue } from '@/lib/marketplace/service';
import { unauthorized } from '@/lib/utils/http';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  return NextResponse.json(await getRewardsCatalogue(user.id), { headers: { 'Cache-Control': 'no-store' } });
}
