import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { AnalyseClient } from '@/components/analyse/AnalyseClient';
import { AnalyseLanding } from '@/components/analyse/AnalyseLanding';
import { ClipWorkspace } from '@/components/replay/ClipWorkspace';
import { PageTitle } from '@/components/app/blocks';
import { DashboardShell } from '@/components/layout/DashboardShell';

export const metadata: Metadata = { title: 'Analyse', description: 'AI-powered cricket motion analysis' };

// Lives outside (dashboard) because that layout redirects signed-out visitors, who get a public landing page here.
export default async function AnalysePage({ searchParams }: { searchParams: Promise<{ part?: string; tab?: string; view?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <AnalyseLanding />;

  const { part, tab, view } = await searchParams;
  const initialTab = tab === 'netlab' ? 'net' : 'pose';
  // Technique analysis runs on the phone. A Free account is not sent to the paid-plan screen.
  // part=pose is the phone's Technique tab, so Net Lab is not shown twice.
  return (
    <DashboardShell user={user}>
      <div style={{ marginBottom: 14 }}><PageTitle tag={initialTab === 'net' ? 'NET LAB · EARLY ACCESS' : undefined}>{initialTab === 'net' ? 'Net Lab' : 'Analysis'}</PageTitle></div>
      {initialTab === 'pose' ? (
        <ClipWorkspace initialView={view === '3d' ? '3d' : '2d'}>
          <AnalyseClient key={initialTab} poseOnly={part === 'pose'} initialTab={initialTab} />
        </ClipWorkspace>
      ) : <AnalyseClient key={initialTab} poseOnly={part === 'pose'} initialTab={initialTab} />}
    </DashboardShell>
  );
}
