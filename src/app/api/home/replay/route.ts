// GET /api/home/replay → the body points of the latest saved clip, for the 3D replay. Older clips saved before this
// existed have none, and the answer says so. `replay` is the latest clip good enough to show in 3D, if any.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { refuseIfLocked } from '@/lib/account/lock';
import { validKeypoints } from '@/lib/analysis/keypoints';
import { pickReplayClip, replayData } from '@/lib/replay/clip';
import { unauthorized } from '@/lib/utils/http';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const { data } = await createAdminClient().from('analysis_results').select('created_at, result_json')
    .eq('user_id', user.id).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(10);
  const rows = (data ?? []) as Array<{ created_at: string; result_json: { keypoints?: unknown } | null }>;
  // `replay` is the latest clip that is good enough for 3D (close-range, real world points, enough body), or null.
  // `keypoints` is the older field the phone app reads: the latest clip with any body points.
  const clip = pickReplayClip(rows);
  const replay = clip ? replayData(clip) : null;
  for (const row of rows) {
    const k = validKeypoints(row.result_json?.keypoints);
    if (k) return NextResponse.json({ empty: false, at: row.created_at, keypoints: k, replay });
  }
  return NextResponse.json({ empty: true, replay });
}
