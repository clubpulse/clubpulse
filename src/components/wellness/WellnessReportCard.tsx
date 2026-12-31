import { DownloadReportButton } from '@/components/reports/DownloadReportButton';
import { card, eyebrow } from '@/components/wellness/v1/WellnessFrame';

export function WellnessReportCard({
  junior,
  hasData,
  childId,
}: {
  junior: boolean;
  hasData: boolean;
  childId?: string;
}) {
  const href = childId ? `/api/reports/wellness?child=${encodeURIComponent(childId)}` : '/api/reports/wellness';
  return (
    <section aria-label="Wellness report" style={{ ...card, display: 'grid', gap: 10 }}>
      <h2 style={eyebrow}>Wellness report</h2>
      {junior && !childId ? (
        <p style={{ margin: 0, lineHeight: 1.5 }}>Your parent or guardian can download this report. It stays with them.</p>
      ) : !hasData ? (
        <p style={{ margin: 0, lineHeight: 1.5 }}>No check-ins in the last 4 weeks yet. Check in on a few days, then download this report.</p>
      ) : (
        <>
          <p style={{ margin: 0, lineHeight: 1.5 }}>A short report on the last 4 weeks: sleep, mood, soreness and stress, compared only with earlier weeks.</p>
          <DownloadReportButton href={href} filename="shiftup-wellness.pdf" label="Download report" />
        </>
      )}
    </section>
  );
}
