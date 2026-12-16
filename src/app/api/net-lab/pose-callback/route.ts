// POST /api/net-lab/pose-callback
// The pose service's result for one ball, posted when its background job finishes. Not a user route: it takes the shared key
// (NET_LAB_TRACKER_KEY) and nothing else, and only for a ball that is waiting for a reading.
import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { acceptPoseCallback } from '@/lib/net-lab/replay/pose-job';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const r = await acceptPoseCallback(createAdminClient() as never, req.headers.get('authorization'), body);
  return NextResponse.json(r.body, { status: r.status, headers: { 'Cache-Control': 'no-store' } });
}
