import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth/server';
import { getAudience } from '@/lib/nav/audience';
import { Note, PageTitle } from '@/components/app/blocks';
import { CoachRoster } from '@/components/coach/CoachRoster';
import { PlayersProgress } from '@/components/coaching/PlayersProgress';
import { DownloadReportButton } from '@/components/reports/DownloadReportButton';

export const metadata: Metadata = {
  title: 'Form Guide',
  description: "Your players' technique progress.",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The same My Students screen as the phone. ?student=<id> opens that one student's own technique progress; the server
// (/api/analysis/player-progress) still decides whether this coach may see them.
export default async function FormGuidePage({ searchParams }: { searchParams: Promise<{ student?: string }> }) {
  const user = await requireUser();
  const [audience, { student }] = await Promise.all([getAudience(user.id), searchParams]);
  const coach = audience.roles.includes('coach');

  if (!coach) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <PageTitle>My Students</PageTitle>
        <Note>Form Guide is for coaches. Players follow their own marks in My Progress.</Note>
      </div>
    );
  }
  if (student && UUID.test(student)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Link href="/form-guide" style={{ color: '#C6FF1A', fontWeight: 700, fontSize: 14, textDecoration: 'none' }}>My Students</Link>
        <PageTitle>Technique progress</PageTitle>
        <Note>Latest against the one before, and the run across recent sessions. Wellness is never shown for under-18s.</Note>
        <DownloadReportButton href={`/api/reports/progress?player=${encodeURIComponent(student)}`} filename="shiftup-progress.pdf" />
        <PlayersProgress embedded only={student} />
      </div>
    );
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <DownloadReportButton href="/api/reports/squad" filename="shiftup-squad.pdf" />
      <CoachRoster mode="students" />
    </div>
  );
}
