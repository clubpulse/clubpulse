// GET /api/home/replay → the body points of the latest saved clip, for the 3D replay. Older clips saved before this
// existed have none, and the answer says so.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { refuseIfLocked } from '@/lib/account/lock';
import { validKeypoints } from '@/lib/analysis/keypoints';
import { unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const { data } = await createAdminClient().from('analysis_results').select('created_at, result_json')
    .eq('user_id', user.id).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(10);
  for (const row of (data ?? []) as Array<{ created_at: string; result_json: { keypoints?: unknown } | null }>) {
    const k = validKeypoints(row.result_json?.keypoints);
    if (k) return NextResponse.json({ empty: false, at: row.created_at, keypoints: k });
  }
  return NextResponse.json({ empty: true });
}
