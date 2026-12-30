import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { verifiedChildForParent } from '@/lib/parent/routine';
import { clipsFromRows } from '@/lib/reports/clips';
import { sessionProgressOf } from '@/lib/reports/session-progress';
import { SessionProgressPanel } from '@/components/reports/SessionProgressPanel';
import { parseSessionParam } from '@/lib/analysis/session';

export const metadata: Metadata = { title: 'Session progress' };

export default async function ParentSessionProgressPage({ params }: { params: Promise<{ childId: string; sessionId: string }> }) {
  const user = await requireUser();
  const { childId, sessionId } = await params;
  const child = await verifiedChildForParent(user.id, childId);
  if (!child) notFound();
  const admin = createAdminClient();
  const parsed = parseSessionParam(decodeURIComponent(sessionId));
  if (!parsed) notFound();
  const { data } = await admin.from('analysis_results').select('id, created_at, result_json, coaching_paragraph, session_id').eq('user_id', child.linkedUserId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(80);
  const clips = clipsFromRows((data ?? []) as Array<{ id: string; created_at: string; result_json: unknown; coaching_paragraph: string | null; session_id?: string | null }>);
  let currentId: string | null = null;
  if (parsed.kind === 'ball') currentId = parsed.id;
  else currentId = clips.find((c) => c.sessionId === parsed.id)?.id ?? null;
  if (currentId && !clips.some((c) => c.id === currentId || c.sessionId === parsed.id)) notFound();
  const progress = sessionProgressOf(clips, currentId);
  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <SessionProgressPanel progress={progress} sessionParam={decodeURIComponent(sessionId)} childId={childId} />
    </div>
  );
}
