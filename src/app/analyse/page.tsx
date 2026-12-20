import { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { AnalyseClient } from '@/components/analyse/AnalyseClient';
import { AnalyseLanding } from '@/components/analyse/AnalyseLanding';
import { ClipWorkspace } from '@/components/replay/ClipWorkspace';
import { PageTitle } from '@/components/app/blocks';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { FieldingAnalyseClient } from '@/components/analyse/FieldingAnalyseClient';
import { FIELDING_LABELS, FIELDING_TYPES, isFieldingType } from '@/lib/analysis/fielding';
import { lessonById } from '@/lib/academy-v1/content';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { getAudience } from '@/lib/nav/audience';
import { ROLE_COOKIE, homeRole } from '@/lib/nav/role-pages';
import { CoachRoster } from '@/components/coach/CoachRoster';

export const metadata: Metadata = { title: 'Analyse', description: 'AI-powered cricket motion analysis' };

// Lives outside (dashboard) because that layout redirects signed-out visitors, who get a public landing page here.
export default async function AnalysePage({ searchParams }: { searchParams: Promise<{ part?: string; tab?: string; view?: string; type?: string; lesson?: string; as?: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <AnalyseLanding />;

  const { part, tab, view, type, lesson, as } = await searchParams;
  // A coach's Reviews tab opens here: the same Student Clips list as the phone (Pending / Completed). Someone who is also a
  // player gets the analysis tools when they are viewing as a player, or when a tool address is asked for.
  if (!part && !tab && !view && !type && !lesson) {
    const [audience, jar] = await Promise.all([getAudience(user.id), cookies()]);
    if (homeRole(audience, typeof as === 'string' ? as : undefined, jar.get(ROLE_COOKIE)?.value)?.role === 'coach') {
      return <DashboardShell user={user}><CoachRoster mode="reviews" /></DashboardShell>;
    }
  }
  // Throw, Catch and Ground fielding. Opened from a lesson, the score goes back to that lesson.
  if (isFieldingType(type)) {
    const lessonId = lesson && lessonById(lesson) ? lesson : null;
    return (
      <DashboardShell user={user}>
        <FieldingAnalyseClient type={type} lessonId={lessonId} backHref={lessonId ? `/academy/lesson/${lessonId}` : '/analyse'} />
      </DashboardShell>
    );
  }
  const initialTab = tab === 'netlab' ? 'net' : 'pose';
  // Technique analysis runs on the phone. A Free account is not sent to the paid-plan screen.
  // part=pose is the phone's Technique tab, so Net Lab is not shown twice.
  return (
    <DashboardShell user={user}>
      <div style={{ marginBottom: 14 }}><PageTitle tag={initialTab === 'net' ? 'NET LAB · EARLY ACCESS' : undefined}>{initialTab === 'net' ? 'Net Lab' : 'Analysis'}</PageTitle></div>
      {initialTab === 'pose' && part !== 'pose' && (
        <nav aria-label="Fielding" data-analysis-types style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
          {FIELDING_TYPES.map((t) => (
            <Link key={t} href={`/analyse?type=${t}`} style={{ padding: '8px 14px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.2)', color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>{FIELDING_LABELS[t]}</Link>
          ))}
        </nav>
      )}
      {initialTab === 'pose' ? (
        <ClipWorkspace initialView={view === '3d' ? '3d' : '2d'} poseOnly={part === 'pose'} initialTab={initialTab} />
      ) : <AnalyseClient key={initialTab} poseOnly={part === 'pose'} initialTab={initialTab} />}
    </DashboardShell>
  );
}
