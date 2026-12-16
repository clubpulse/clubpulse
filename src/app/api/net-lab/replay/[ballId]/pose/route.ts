// The body reading for one ball's replay.
//   GET  -> { state: 'ready' | 'reading' | 'failed' | 'none', pose? }   the replay polls this while it shows "Reading body..."
//   POST -> starts the reading (or runs it again with ?force=1); the player only, never a coach
// Both go through loadReplay, so the owner / linked coach / consent / junior DBS checks are the same as for the clip itself.
import { NextRequest, NextResponse } from 'next/server';
import { refuseIfFilmConsentMissing } from '@/lib/academy-v1/server';
import { getRequestAuth } from '@/lib/supabase/request-auth';
import { requireUploadConsent } from '@/lib/safeguarding/upload-consent-server';
import { createAdminClient } from '@/lib/supabase/admin';
import { loadReplay } from '@/lib/net-lab/replay/server';
import { startPoseJob, type PoseRecord } from '@/lib/net-lab/replay/pose-job';
import { fail, unauthorized } from '@/lib/utils/http';

export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const view = (r: PoseRecord) => (r.state === 'ready' ? { state: r.state, pose: r.pose } : r.state === 'failed' ? { state: r.state, reason: r.reason } : { state: r.state });

export async function GET(req: NextRequest, { params }: { params: Promise<{ ballId: string }> }) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  const res = await loadReplay(user.id, (await params).ballId);
  if (!res.ok) return fail(res.error, res.status);
  return NextResponse.json(view(res.data.poseRecord), { headers: noStore });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ ballId: string }> }) {
  const { user } = await getRequestAuth(req);
  if (!user) return unauthorized();
  { const noConsent = await refuseIfFilmConsentMissing(user.id); if (noConsent) return noConsent; }
  { const refused = await requireUploadConsent(req, user.id, ['netlab']); if (refused) return refused; }
  const res = await loadReplay(user.id, (await params).ballId);
  if (!res.ok) return fail(res.error, res.status);
  if (res.data.as !== 'owner') return fail('Only the player can start this.', 403);
  const force = new URL(req.url).searchParams.get('force') === '1';
  const out = await startPoseJob(createAdminClient() as never, { id: res.data.ballId, storage_path: res.data.storagePath }, { force });
  return NextResponse.json(view(out), { status: out.state === 'reading' ? 202 : 200, headers: noStore });
}
