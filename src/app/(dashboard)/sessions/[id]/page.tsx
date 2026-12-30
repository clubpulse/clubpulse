import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ballDetails, loadBallNotes, loadSession, reportFor } from '@/lib/analysis/session-server';
import { sessionStats } from '@/lib/analysis/session';
import { SessionReportView } from '@/components/sessions/SessionReportView';
import { clipsFromRows } from '@/lib/reports/clips';
import { sessionProgressOf } from '@/lib/reports/session-progress';

export const metadata: Metadata = { title: 'Session report', robots: { index: false } };

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const supabase = await createClient();
  const loaded = await loadSession(supabase, user.id, decodeURIComponent(id));
  if (!loaded) notFound();
  const report = await reportFor(supabase, user.id, loaded);
  const stats = sessionStats(loaded.balls);
  const details = await ballDetails(supabase, loaded);
  // Row security has already limited the notes to what this person may see. The admin client only reads the coaches' names.
  const notes = await loadBallNotes(supabase, loaded, async (ids) => {
    const { data } = await createAdminClient().from('profiles').select('id, full_name').in('id', ids);
    return new Map(((data ?? []) as Array<{ id: string; full_name: string | null }>).filter((p) => p.full_name).map((p) => [p.id, p.full_name as string]));
  });
  const { data: pose } = await supabase.from('analysis_results').select('id, created_at, result_json, coaching_paragraph, session_id').eq('user_id', loaded.ownerId).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(80);
  const currentId = loaded.rows[loaded.rows.length - 1]?.id ?? loaded.rows[0]?.id ?? null;
  const progress = sessionProgressOf(clipsFromRows((pose ?? []) as Array<{ id: string; created_at: string; result_json: unknown; coaching_paragraph: string | null; session_id?: string | null }>), currentId);
  return (
    <SessionReportView
      startedAt={loaded.session.started_at}
      mode={loaded.session.mode}
      ballCount={stats.ballCount}
      avgMark={loaded.session.avg_mark ?? stats.avgMark}
      bestMark={loaded.session.best_mark ?? stats.bestMark}
      report={report}
      details={details}
      notes={notes}
      viewer={loaded.viewer}
      sessionParam={decodeURIComponent(id)}
      progress={progress}
    />
  );
}
