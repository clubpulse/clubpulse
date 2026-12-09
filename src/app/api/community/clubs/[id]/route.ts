// GET /api/community/clubs/:id → a Club Page: the club's profile, who follows it and whether you do

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { fail, unauthorized } from '@/lib/utils/http';
import { communityOpen } from '@/lib/community/service';
import { getClubProfile } from '@/lib/community/social';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  if (!communityOpen()) return fail('The Community is not open yet.', 404);
  const result = await getClubProfile(user.id, (await params).id);
  return result.success ? NextResponse.json(result.data) : fail(result.error, 404);
}
