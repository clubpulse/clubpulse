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
import { signedStillsFor } from '@/lib/reports/signed-stills';
import { stillsAllowed, stillsJuniorFromLock } from '@/lib/reports/access';
import { accountLockFor } from '@/lib/account/lock';
import { keyPhaseFor } from '@/lib/reports/stills';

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
  const clips = clipsFromRows((pose ?? []) as Array<{ id: string; created_at: string; result_json: unknown; coaching_paragraph: string | null; session_id?: string | null }>);
  const progress = sessionProgressOf(clips, currentId);
  const admin = createAdminClient();
  const lock = await accountLockFor(admin, loaded.ownerId);
  const { data: child } = await admin.from('child_profiles').select('photo_consent').eq('linked_user_id', loaded.ownerId).maybeSingle();
  const allowStills = stillsAllowed({ junior: stillsJuniorFromLock(lock), photoConsent: (child?.photo_consent as boolean | null) ?? null, viewer: loaded.viewer === 'coach' ? 'coach' : 'player' });
  const currentRow = (pose ?? []).find((r) => (r as { id: string }).id === currentId) as { result_json?: unknown } | undefined;
  const currentStills = await signedStillsFor(currentRow?.result_json, allowStills);
  const key = keyPhaseFor(progress?.current.mode);
  const currentStill = currentStills.find((s) => s.key === key) ?? currentStills[0] ?? null;
  const previousRow = progress?.previous ? (pose ?? []).find((r) => (r as { id: string }).id === progress.previous?.id) as { result_json?: unknown } | undefined : undefined;
  const previousStills = previousRow ? await signedStillsFor(previousRow.result_json, allowStills) : [];
  const previousStill = previousStills.find((s) => s.key === key) ?? previousStills[0] ?? null;
  const thumbs = [];
  if (progress) {
    for (const clip of progress.clips) {
      const row = (pose ?? []).find((r) => (r as { id: string }).id === clip.id) as { result_json?: unknown } | undefined;
      const stills = await signedStillsFor(row?.result_json, allowStills);
      thumbs.push(stills.find((s) => s.key === keyPhaseFor(clip.mode)) ?? stills[0] ?? null);
    }
  }
  const ballStills: Record<string, Array<{ key: string; label: string; url: string }>> = {};
  for (const row of loaded.rows) ballStills[row.id] = await signedStillsFor(row.result_json, allowStills);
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
      previousStill={previousStill}
      currentStill={currentStill}
      thumbs={thumbs}
      ballStills={ballStills}
    />
  );
}
