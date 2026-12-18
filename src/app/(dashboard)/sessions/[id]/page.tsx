import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/server';
import { createClient } from '@/lib/supabase/server';
import { ballDetails, loadSession, reportFor } from '@/lib/analysis/session-server';
import { sessionStats } from '@/lib/analysis/session';
import { SessionReportView } from '@/components/sessions/SessionReportView';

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
  return (
    <SessionReportView
      startedAt={loaded.session.started_at}
      mode={loaded.session.mode}
      ballCount={stats.ballCount}
      avgMark={loaded.session.avg_mark ?? stats.avgMark}
      bestMark={loaded.session.best_mark ?? stats.bestMark}
      report={report}
      details={details}
    />
  );
}
