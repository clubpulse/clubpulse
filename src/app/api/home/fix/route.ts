// GET /api/home/fix → "one clear fix" from the player's latest analysed clip, with the before and after against the
// last clip of the same kind. Every word comes from the saved marks; nothing is invented.

import { NextRequest, NextResponse } from 'next/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { refuseIfLocked } from '@/lib/account/lock';
import { sameKind, type SavedAnalysis } from '@/lib/analysis/compare';
import { pickFix } from '@/lib/launch/fix';
import { unauthorized } from '@/lib/utils/http';
import { oneFixOf } from '@/lib/coach/simple-read';

export async function GET(req: NextRequest) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const locked = await refuseIfLocked(user.id); if (locked) return locked; }

  const { data } = await createAdminClient().from('analysis_results').select('created_at, coaching_paragraph, result_json')
    .eq('user_id', user.id).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(30);
  const rows = ((data ?? []) as Array<{ created_at: string; coaching_paragraph: string | null; result_json: Partial<SavedAnalysis> | null }>)
    .filter((r) => r.result_json && typeof r.result_json.mode === 'string' && typeof r.result_json.overall === 'number' && Array.isArray(r.result_json.metrics));
  if (!rows.length) return NextResponse.json({ empty: true });

  const latest = rows[0].result_json as SavedAnalysis;
  const before = rows.slice(1).map((r) => r.result_json as SavedAnalysis).find((r) => sameKind(latest, r)) ?? null;
  return NextResponse.json({ empty: false, at: rows[0].created_at, ...pickFix(latest, before), advice: oneFixOf(rows[0]) });
}
