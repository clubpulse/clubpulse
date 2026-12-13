import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { accountLockFor } from '@/lib/account/lock';
import { validKeypoints } from '@/lib/analysis/keypoints';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { ClipViewToggle } from '@/components/replay/ClipViewToggle';
import { ReplayViewer } from '@/components/replay/ReplayViewer';
import type { P3 } from '@/lib/replay/ground';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '3D replay' };

// Clip > 3D: the latest analysed clip as a figure standing on a cricket ground.
export default async function ReplayPage() {
  const { data: { user } } = await (await createClient()).auth.getUser();
  if (!user) redirect('/auth/sign-in?redirectTo=/analyse/replay');
  const admin = createAdminClient();
  const lock = await accountLockFor(admin, user.id);
  let keypoints: P3[][] | null = null;
  if (!lock.locked) {
    const { data } = await admin.from('analysis_results').select('result_json').eq('user_id', user.id).eq('analysis_type', 'pose').order('created_at', { ascending: false }).limit(10);
    for (const row of (data ?? []) as Array<{ result_json: { keypoints?: unknown } | null }>) {
      const k = validKeypoints(row.result_json?.keypoints);
      if (k) { keypoints = k as P3[][]; break; }
    }
  }
  return (
    <DashboardShell user={user}>
      <ClipViewToggle active="3d" />
      <h1 style={{ fontFamily: "'Bricolage Grotesque', sans-serif", fontWeight: 800, fontSize: 30, letterSpacing: '-0.02em', margin: '0 0 6px' }}>3D replay</h1>
      <p style={{ margin: '0 0 16px', color: 'rgba(255,255,255,.75)' }}>Your latest clip, turned so you can see it from any side.</p>
      {keypoints ? <ReplayViewer keypoints={keypoints} /> : (
        <div style={{ padding: 20, borderRadius: 18, background: 'rgba(255,255,255,.05)' }}>
          <p style={{ margin: 0, fontWeight: 700 }}>No replay yet</p>
          <p style={{ margin: '6px 0 0', color: 'rgba(255,255,255,.75)' }}>Film a clip to get a replay you can turn. Clips filmed before this update do not have one.</p>
          <Link href="/analyse" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 44, marginTop: 10, color: '#C6FF1A', fontWeight: 700 }}>Film a clip</Link>
        </div>
      )}
    </DashboardShell>
  );
}
