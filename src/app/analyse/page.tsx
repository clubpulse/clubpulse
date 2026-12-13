import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { AnalyseClient } from '@/components/analyse/AnalyseClient';
import { AnalyseLanding } from '@/components/analyse/AnalyseLanding';
import { ClipViewToggle } from '@/components/replay/ClipViewToggle';
import { DashboardShell } from '@/components/layout/DashboardShell';

export const metadata: Metadata = { title: 'Analyse', description: 'AI-powered cricket motion analysis' };

// Lives outside (dashboard) because that layout redirects signed-out visitors, who get a public landing page here.
export default async function AnalysePage({ searchParams }: { searchParams: Promise<{ part?: string; tab?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <AnalyseLanding />;

  const { part, tab } = await searchParams;
  const initialTab = tab === 'netlab' ? 'net' : 'pose';
  // Technique analysis runs on the phone. A Free account is not sent to the paid-plan screen.
  // part=pose is the phone's Technique tab, so Net Lab is not shown twice.
  return (
    <DashboardShell user={user}>
      {initialTab === 'pose' ? <ClipViewToggle active="2d" /> : null}
      <AnalyseClient key={initialTab} poseOnly={part === 'pose'} initialTab={initialTab} />
    </DashboardShell>
  );
}
